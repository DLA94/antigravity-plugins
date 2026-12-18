import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");
const releaseRoot = path.join(projectRoot, "release");
const stagedDir = path.join(releaseRoot, "office-opener");

const ALLOWED_PLUGIN_KEYS = new Set([
  "name",
  "displayName",
  "version",
  "description",
  "logo",
  "suggestedPrompts",
  "author",
  "homepage",
  "repository",
  "disabled",
]);

const FORBIDDEN_RELEASE_PATTERNS = [
  /(^|\/)(test|tests|spec|specs|fixture|fixtures)(\/|$)/i,
  /\.test\.|\.spec\./i,
  /\.DS_Store$/i,
  /^\._/,
  /^\.env/i,
  /node_modules/i,
  /\.(docx?|pdf|pptx?|xlsx?|wps|dps|et)$/i,
  /(^|\/)\.data(\/|$)/i,
  /(^|\/)(preferences|recent)\.json$/i,
];

function copyFile(src, dest, mode) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  if (typeof mode === "number") {
    fs.chmodSync(dest, mode);
  }
}

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function main() {
  const serverCjs = path.join(distDir, "server.cjs");
  const appHtml = path.join(distDir, "app.html");
  if (!fs.existsSync(serverCjs) || !fs.existsSync(appHtml)) {
    throw new Error("dist/server.cjs or dist/app.html missing. Run `npm run build` first.");
  }

  const pluginJson = JSON.parse(fs.readFileSync(path.join(projectRoot, "plugin.json"), "utf8"));
  const version = pluginJson.version || "1.0.0";

  // Validate plugin.json keys
  for (const key of Object.keys(pluginJson)) {
    if (!ALLOWED_PLUGIN_KEYS.has(key)) {
      throw new Error(`Unsupported top-level key in plugin.json: ${key}`);
    }
  }

  // Validate mcp_config.json
  JSON.parse(fs.readFileSync(path.join(projectRoot, "mcp_config.json"), "utf8"));

  // Clean and stage release/office-opener with runtime & user-installer files ONLY
  fs.rmSync(releaseRoot, { recursive: true, force: true });
  fs.mkdirSync(stagedDir, { recursive: true });

  copyFile(path.join(projectRoot, "plugin.json"), path.join(stagedDir, "plugin.json"));
  copyFile(path.join(projectRoot, "mcp_config.json"), path.join(stagedDir, "mcp_config.json"));
  copyFile(path.join(projectRoot, "bin/start.sh"), path.join(stagedDir, "bin/start.sh"), 0o755);
  copyFile(path.join(projectRoot, "install.sh"), path.join(stagedDir, "install.sh"), 0o755);
  copyFile(path.join(projectRoot, "uninstall.sh"), path.join(stagedDir, "uninstall.sh"), 0o755);
  copyFile(path.join(projectRoot, "install.ps1"), path.join(stagedDir, "install.ps1"));
  copyFile(path.join(projectRoot, "uninstall.ps1"), path.join(stagedDir, "uninstall.ps1"));
  copyFile(path.join(projectRoot, "assets/logo.svg"), path.join(stagedDir, "assets/logo.svg"));
  copyFile(path.join(projectRoot, "rules/AGENTS.md"), path.join(stagedDir, "rules/AGENTS.md"));
  copyFile(path.join(projectRoot, "README.md"), path.join(stagedDir, "README.md"));
  copyFile(path.join(projectRoot, "README.en.md"), path.join(stagedDir, "README.en.md"));
  for (const changelog of ["CHANGELOG.md", "CHANGELOG.en.md"]) {
    const clPath = path.join(projectRoot, changelog);
    if (fs.existsSync(clPath)) {
      copyFile(clPath, path.join(stagedDir, changelog));
    }
  }
  copyFile(path.join(projectRoot, "LICENSE"), path.join(stagedDir, "LICENSE"));
  copyFile(serverCjs, path.join(stagedDir, "dist/server.cjs"));
  copyFile(appHtml, path.join(stagedDir, "dist/app.html"));

  // Automated hygiene checks: zero test/private files, zero personal path leaks
  const textExts = new Set([".json", ".md", ".sh", ".ps1", ".svg", ".html", ".cjs", ""]);
  for (const file of walkFiles(stagedDir)) {
    const rel = path.relative(stagedDir, file).replace(/\\/g, "/");
    for (const pattern of FORBIDDEN_RELEASE_PATTERNS) {
      if (pattern.test(rel) || pattern.test(path.basename(file))) {
        throw new Error(`Forbidden test or private file in release staging: ${rel}`);
      }
    }
    const ext = path.extname(file).toLowerCase();
    if (!textExts.has(ext) && path.basename(file) !== "LICENSE") continue;
    const content = fs.readFileSync(file, "utf8");
    if (/\/Users\/dong\b|C:\\Users\\dong\b|\/Users\/[^/\s]+\/Agent\b/i.test(content)) {
      throw new Error(`Personal path leaked in staged file: ${rel}`);
    }
  }

  const stagedHtml = fs.readFileSync(path.join(stagedDir, "dist/app.html"), "utf8");
  const htmlSize = Buffer.byteLength(stagedHtml, "utf8");
  if (htmlSize === 0 || htmlSize >= 10 * 1024 * 1024) {
    throw new Error(`Invalid staged app.html size: ${htmlSize}`);
  }
  if (/<(script|link)\b[^>]+\b(src|href)\s*=\s*["']https?:/i.test(stagedHtml)) {
    throw new Error("Staged app.html contains external http(s) script or stylesheet tags");
  }

  const zipName = `office-opener-v${version}.zip`;
  const tarName = `office-opener-v${version}.tar.gz`;
  const zipPath = path.join(releaseRoot, zipName);
  const tarPath = path.join(releaseRoot, tarName);

  // Create clean cross-platform archives (no macOS resource forks / AppleDouble files)
  execFileSync("zip", ["-r", "-X", "-q", zipName, "office-opener"], { cwd: releaseRoot });
  execFileSync("tar", ["-czf", tarName, "office-opener"], {
    cwd: releaseRoot,
    env: { ...process.env, COPYFILE_DISABLE: "1" },
  });

  const sums = [
    `${sha256File(zipPath)}  ${zipName}`,
    `${sha256File(tarPath)}  ${tarName}`,
  ].join("\n") + "\n";
  fs.writeFileSync(path.join(releaseRoot, "SHA256SUMS.txt"), sums, "utf8");

  console.log(`Packaged release artifacts in ${releaseRoot}:`);
  console.log(`- ${zipName} (${(fs.statSync(zipPath).size / 1024).toFixed(1)} KB)`);
  console.log(`- ${tarName} (${(fs.statSync(tarPath).size / 1024).toFixed(1)} KB)`);
  console.log(`- SHA256SUMS.txt`);
}

main();
