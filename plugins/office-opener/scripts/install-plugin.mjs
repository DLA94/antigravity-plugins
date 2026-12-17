import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");
const targetDir = path.join(os.homedir(), ".gemini", "config", "plugins", "office-opener");

function copyFileEnsuringDir(src, dest, mode) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  if (typeof mode === "number") {
    fs.chmodSync(dest, mode);
  }
}

function main() {
  const serverCjs = path.join(distDir, "server.cjs");
  const appHtml = path.join(distDir, "app.html");
  if (!fs.existsSync(serverCjs) || !fs.existsSync(appHtml)) {
    throw new Error("dist/server.cjs or dist/app.html missing. Run `npm run build` first.");
  }

  fs.mkdirSync(targetDir, { recursive: true });

  copyFileEnsuringDir(path.join(projectRoot, "plugin.json"), path.join(targetDir, "plugin.json"));
  if (process.platform === "win32") {
    copyFileEnsuringDir(path.join(projectRoot, "mcp_config.json"), path.join(targetDir, "mcp_config.json"));
  } else {
    fs.writeFileSync(
      path.join(targetDir, "mcp_config.json"),
      JSON.stringify(
        {
          mcpServers: {
            opener: {
              command: "/bin/bash",
              args: ["${PLUGIN_ROOT}/bin/start.sh", "--data-dir=${PLUGIN_DATA}"],
            },
          },
        },
        null,
        2,
      ) + "\n",
      "utf8",
    );
  }

  copyFileEnsuringDir(path.join(projectRoot, "bin/start.sh"), path.join(targetDir, "bin/start.sh"), 0o755);
  copyFileEnsuringDir(path.join(projectRoot, "assets/logo.svg"), path.join(targetDir, "assets/logo.svg"));
  copyFileEnsuringDir(path.join(projectRoot, "rules/AGENTS.md"), path.join(targetDir, "rules/AGENTS.md"));
  copyFileEnsuringDir(path.join(projectRoot, "README.md"), path.join(targetDir, "README.md"));
  if (fs.existsSync(path.join(projectRoot, "README.zh-CN.md"))) {
    copyFileEnsuringDir(path.join(projectRoot, "README.zh-CN.md"), path.join(targetDir, "README.zh-CN.md"));
  }
  copyFileEnsuringDir(path.join(projectRoot, "LICENSE"), path.join(targetDir, "LICENSE"));

  copyFileEnsuringDir(serverCjs, path.join(targetDir, "dist/server.cjs"));
  copyFileEnsuringDir(appHtml, path.join(targetDir, "dist/app.html"));

  console.log(`Installed office-opener plugin to ${targetDir}`);
}

main();
