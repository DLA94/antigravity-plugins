import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");
const releaseRoot = path.join(projectRoot, "release");
const stagedDir = path.join(releaseRoot, "usage-monitor");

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
  /(^|\/)\.data(\/|$)/i,
  /(^|\/)state\.json$/i,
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
  if (!fs.existsSync(serverCjs)) {
    throw new Error("dist/server.cjs missing. Run `npm run build` first.");
  }

  const pluginJson = JSON.parse(fs.readFileSync(path.join(projectRoot, "plugin.json"), "utf8"));
  const version = pluginJson.version || "1.0.0";

  for (const key of Object.keys(pluginJson)) {
    if (!ALLOWED_PLUGIN_KEYS.has(key)) {
      throw new Error(`Unsupported top-level key in plugin.json: ${key}`);
    }
  }

  JSON.parse(fs.readFileSync(path.join(projectRoot, "mcp_config.json"), "utf8"));

  fs.rmSync(releaseRoot, { recursive: true, force: true });
  fs.mkdirSync(stagedDir, { recursive: true });

  copyFile(path.join(projectRoot, "plugin.json"), path.join(stagedDir, "plugin.json"));
  copyFile(path.join(projectRoot, "mcp_config.json"), path.join(stagedDir, "mcp_config.json"));
  copyFile(path.join(projectRoot, "bin/start.sh"), path.join(stagedDir, "bin/start.sh"), 0o755);
  copyFile(path.join(projectRoot, "install.sh"), path.join(stagedDir, "install.sh"), 0o755);
  copyFile(path.join(projectRoot, "uninstall.sh"), path.join(stagedDir, "uninstall.sh"), 0o755);
  copyFile(path.join(projectRoot, "assets/logo.svg"), path.join(stagedDir, "assets/logo.svg"));
  for (const img of [
    "preview-light-hud.png",
    "preview-light-stats.jpg",
    "preview-light-settings.jpg",
    "preview-dark-hud.png",
    "preview-dark-stats.jpg",
    "preview-dark-settings.jpg",
  ]) {
    const imgPath = path.join(projectRoot, "assets", img);
    if (fs.existsSync(imgPath)) {
      copyFile(imgPath, path.join(stagedDir, "assets", img));
    }
  }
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

  const hudBin = path.join(distDir, "usage-hud");
  if (fs.existsSync(hudBin)) {
    copyFile(hudBin, path.join(stagedDir, "dist/usage-hud"), 0o755);
  }

  const textExts = new Set([".json", ".md", ".sh", ".svg", ".cjs", ""]);
  for (const file of walkFiles(stagedDir)) {
    const rel = path.relative(stagedDir, file).replace(/\\/g, "/");
    if (rel === "dist/usage-hud") continue;
    for (const pattern of FORBIDDEN_RELEASE_PATTERNS) {
      if (pattern.test(rel) || pattern.test(path.basename(file))) {
        throw new Error(`Forbidden test or private file in release staging: ${rel}`);
      }
    }
    const ext = path.extname(file).toLowerCase();
    if (!textExts.has(ext) && path.basename(file) !== "LICENSE") continue;
    const content = fs.readFileSync(file, "utf8");
    if (/\/Users\/[^/\s]+\/Agent\b|C:\\Users\\[^\\\s]+\\Agent\b/i.test(content)) {
      throw new Error(`Personal path leaked in staged file: ${rel}`);
    }
  }

  const zipName = `usage-monitor-v${version}.zip`;
  const tarName = `usage-monitor-v${version}.tar.gz`;
  const zipPath = path.join(releaseRoot, zipName);
  const tarPath = path.join(releaseRoot, tarName);

  execFileSync("zip", ["-r", "-X", "-q", zipName, "usage-monitor"], { cwd: releaseRoot });
  execFileSync("tar", ["-czf", tarName, "usage-monitor"], {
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
