import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");

async function main() {
  fs.mkdirSync(distDir, { recursive: true });

  // 1. Bundle MCP Server -> dist/server.cjs
  await build({
    entryPoints: [path.join(projectRoot, "src/server/index.ts")],
    outfile: path.join(distDir, "server.cjs"),
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node20",
    sourcemap: false,
    logLevel: "info",
  });

  // 2. Bundle MCP App UI -> inlined single-file dist/app.html
  const uiResult = await build({
    entryPoints: [path.join(projectRoot, "src/ui/app.ts")],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    target: "es2022",
    minify: true,
    logLevel: "info",
  });

  const jsCode = uiResult.outputFiles[0].text.replace(/<\/script>/gi, "<\\/script>");
  const cssCode = fs.readFileSync(path.join(projectRoot, "src/ui/styles.css"), "utf8");
  const templateHtml = fs.readFileSync(path.join(projectRoot, "src/ui/template.html"), "utf8");

  const finalHtml = templateHtml
    .replace("/*__INLINE_CSS__*/", () => cssCode)
    .replace("/*__INLINE_JS__*/", () => jsCode);

  const htmlOutPath = path.join(distDir, "app.html");
  fs.writeFileSync(htmlOutPath, finalHtml, "utf8");

  // Validate self-contained HTML constraints (MCP App limit: 10 MiB, strict default CSP)
  const stat = fs.statSync(htmlOutPath);
  if (stat.size === 0 || stat.size >= 10 * 1024 * 1024) {
    throw new Error(`Invalid dist/app.html size: ${stat.size} bytes`);
  }
  if (/<(script|link)\b[^>]+\b(src|href)\s*=\s*["']https?:/i.test(finalHtml)) {
    throw new Error("dist/app.html must not contain external http(s) script or stylesheet tags");
  }

  console.log(`Built dist/server.cjs and dist/app.html (${(stat.size / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
