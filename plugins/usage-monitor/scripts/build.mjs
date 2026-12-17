import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");

function findSwiftCompiler() {
  const cltSwiftc = "/Library/Developer/CommandLineTools/usr/bin/swiftc";
  if (fs.existsSync(cltSwiftc)) return cltSwiftc;
  return "swiftc";
}

function buildNativeHud() {
  if (process.platform !== "darwin") {
    console.log("[usage-monitor] Non-macOS platform detected; skipping native Swift HUD build.");
    return;
  }

  const swiftFiles = [
    path.join(projectRoot, "src/hud/Models.swift"),
    path.join(projectRoot, "src/hud/WindowTracker.swift"),
    path.join(projectRoot, "src/hud/Views.swift"),
    path.join(projectRoot, "src/hud/SettingsPanel.swift"),
    path.join(projectRoot, "src/hud/StatsDrawerPanel.swift"),
    path.join(projectRoot, "src/hud/main.swift"),
  ];
  const outBinary = path.join(distDir, "usage-hud");
  const swiftc = findSwiftCompiler();

  const moduleCacheDir = path.join(os.tmpdir(), "usage-monitor-swift-cache");
  fs.mkdirSync(moduleCacheDir, { recursive: true });
  const args = ["-swift-version", "5", "-O", "-module-cache-path", moduleCacheDir];
  const cltSdk = "/Library/Developer/CommandLineTools/SDKs/MacOSX.sdk";
  if (swiftc.includes("CommandLineTools") && fs.existsSync(cltSdk)) {
    args.push("-sdk", cltSdk);
  }
  args.push(...swiftFiles, "-framework", "AppKit", "-framework", "CoreGraphics", "-o", outBinary);

  execFileSync(swiftc, args, { stdio: "inherit" });
  fs.chmodSync(outBinary, 0o755);
  const stat = fs.statSync(outBinary);
  console.log(`Built dist/usage-hud (${(stat.size / 1024).toFixed(1)} KB)`);
}

async function main() {
  fs.mkdirSync(distDir, { recursive: true });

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

  buildNativeHud();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
