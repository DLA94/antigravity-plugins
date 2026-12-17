import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");
const targetDir = path.join(os.homedir(), ".gemini", "config", "plugins", "usage-monitor");

function copyFileEnsuringDir(src, dest, mode) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  // Unlink existing file first so macOS Mach-O binaries get a fresh inode & code-signature cache entry.
  if (fs.existsSync(dest)) {
    fs.unlinkSync(dest);
  }
  fs.copyFileSync(src, dest);
  if (typeof mode === "number") {
    fs.chmodSync(dest, mode);
  }
}

function main() {
  const serverCjs = path.join(distDir, "server.cjs");
  if (!fs.existsSync(serverCjs)) {
    throw new Error("dist/server.cjs missing. Run `npm run build` first.");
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
            monitor: {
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
  copyFileEnsuringDir(path.join(projectRoot, "README.md"), path.join(targetDir, "README.md"));
  if (fs.existsSync(path.join(projectRoot, "README.zh-CN.md"))) {
    copyFileEnsuringDir(path.join(projectRoot, "README.zh-CN.md"), path.join(targetDir, "README.zh-CN.md"));
  }
  copyFileEnsuringDir(path.join(projectRoot, "LICENSE"), path.join(targetDir, "LICENSE"));
  copyFileEnsuringDir(serverCjs, path.join(targetDir, "dist/server.cjs"));

  const hudBin = path.join(distDir, "usage-hud");
  if (fs.existsSync(hudBin)) {
    copyFileEnsuringDir(hudBin, path.join(targetDir, "dist/usage-hud"), 0o755);
  }

  console.log(`Installed usage-monitor plugin to ${targetDir}`);
}

main();
