import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const RELEASE_DIR = path.resolve("release");
const STAGED_DIR = path.join(RELEASE_DIR, "office-opener");
const STAGED_SERVER_CJS = path.join(STAGED_DIR, "dist", "server.cjs");
const LOCAL_SERVER_CJS = path.resolve("dist/server.cjs");

class StdioMcpClient {
  constructor(command, args, env) {
    this.proc = spawn(command, args, {
      env: { ...process.env, ...env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = "";
    this.stderr = "";

    this.proc.stdout.setEncoding("utf8");
    this.proc.stdout.on("data", (chunk) => {
      this.buffer += chunk;
      let idx;
      while ((idx = this.buffer.indexOf("\n")) !== -1) {
        const line = this.buffer.slice(0, idx).trim();
        this.buffer = this.buffer.slice(idx + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        if (msg.id !== undefined && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) {
            reject(new Error(`RPC ${msg.error.code}: ${msg.error.message}`));
          } else {
            resolve(msg.result);
          }
        }
      }
    });

    this.proc.stderr.setEncoding("utf8");
    this.proc.stderr.on("data", (chunk) => {
      this.stderr += chunk;
    });
  }

  request(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timed out waiting for ${method}. stderr:\n${this.stderr}`));
      }, 10000);

      this.pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });

      this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  notify(method, params = {}) {
    this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  }

  async close() {
    this.proc.stdin.end();
    await new Promise((resolve) => {
      this.proc.once("exit", resolve);
      setTimeout(() => {
        this.proc.kill("SIGTERM");
        resolve();
      }, 1000);
    });
  }
}

async function runCoreMcpSuite(command, args, dataDir, fixturesDir) {
  const cjkDocx = path.join(fixturesDir, "测试文档！！！（终稿）.docx");
  const samplePdf = path.join(fixturesDir, "架构说明.pdf");
  const samplePpt = path.join(fixturesDir, "产品演示.pptx");
  const blockedScript = path.join(fixturesDir, "danger.sh");

  const client = new StdioMcpClient(command, args, {
    OFFICE_OPENER_DRY_RUN: "1",
  });

  try {
    // 1. initialize
    const init = await client.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "office-opener-test", version: "1.0.0" },
    });
    assert.equal(init.serverInfo.name, "office-opener");
    client.notify("notifications/initialized", {});

    // 2. tools/list
    const toolsRes = await client.request("tools/list");
    const toolNames = toolsRes.tools.map((t) => t.name);
    for (const expected of [
      "present_documents",
      "open_document_launcher",
      "open_document",
      "reveal_in_finder",
      "set_default_app",
      "scan_directory",
    ]) {
      assert.ok(toolNames.includes(expected), `Missing tool: ${expected}`);
    }

    const presentTool = toolsRes.tools.find((t) => t.name === "present_documents");
    assert.equal(presentTool._meta?.ui?.resourceUri, "ui://office-opener/viewer.html");
    assert.equal(presentTool._meta?.["ui/resourceUri"], "ui://office-opener/viewer.html");

    const launcherTool = toolsRes.tools.find((t) => t.name === "open_document_launcher");
    assert.equal(
      launcherTool._meta?.["com.google.antigravity/ui"]?.entrypoints?.[0]?.type,
      "aux_pane",
    );

    // 3. resources/list & resources/read
    const resList = await client.request("resources/list");
    assert.ok(resList.resources.some((r) => r.uri === "ui://office-opener/viewer.html"));

    const resRead = await client.request("resources/read", {
      uri: "ui://office-opener/viewer.html",
    });
    const contentItem = resRead.contents[0];
    assert.equal(contentItem.mimeType, "text/html;profile=mcp-app");
    assert.ok(contentItem.text.includes("<!doctype html>") || contentItem.text.includes("<!DOCTYPE html>"));
    assert.ok(contentItem.text.length > 500 && contentItem.text.length < 10 * 1024 * 1024);

    // 4. present_documents with raw path + encoded file:// URI
    const fileList = [
      { path: cjkDocx, label: "CJK 测试文档" },
      { path: pathToFileURL(samplePdf).href, label: "架构 PDF" },
    ];
    const presentResult = await client.request("tools/call", {
      name: "present_documents",
      arguments: { files: fileList },
    });
    assert.equal(presentResult.structuredContent.mode, "inline");
    assert.equal(presentResult.structuredContent.platform, process.platform);
    assert.equal(presentResult.structuredContent.files.length, fileList.length);
    for (const item of presentResult.structuredContent.files) {
      assert.equal(item.exists, true, `Expected file to exist: ${item.path}`);
    }

    const wpsInstalled = Boolean(presentResult.structuredContent.installedApps?.wps?.installed);

    // 5. open_document_launcher with empty {}
    const launcherResult = await client.request("tools/call", {
      name: "open_document_launcher",
      arguments: {},
    });
    assert.equal(launcherResult.structuredContent.mode, "pane");
    assert.equal(launcherResult.structuredContent.platform, process.platform);
    assert.ok(launcherResult.structuredContent.recentFiles.length >= 2);

    // 6. open_document dry-run (WPS if installed on runner, plus system fallback)
    for (const target of [cjkDocx, samplePdf, samplePpt]) {
      const sysRes = await client.request("tools/call", {
        name: "open_document",
        arguments: { path: pathToFileURL(target).href, app: "system" },
      });
      assert.equal(sysRes.isError ?? false, false);
      assert.equal(sysRes.structuredContent.ok, true);
      if (process.platform === "darwin") {
        assert.equal(sysRes.structuredContent.command, "/usr/bin/open");
        assert.deepEqual(sysRes.structuredContent.commandArgs, [target]);
      } else if (process.platform === "linux") {
        assert.equal(sysRes.structuredContent.command, "xdg-open");
        assert.deepEqual(sysRes.structuredContent.commandArgs, [target]);
      }

      if (wpsInstalled) {
        const wpsRes = await client.request("tools/call", {
          name: "open_document",
          arguments: { path: pathToFileURL(target).href, app: "wps" },
        });
        assert.equal(wpsRes.isError ?? false, false);
        assert.equal(wpsRes.structuredContent.ok, true);
        if (process.platform === "darwin") {
          assert.deepEqual(wpsRes.structuredContent.commandArgs, [
            "-b",
            "com.kingsoft.wpsoffice.mac",
            target,
          ]);
        }
      }
    }

    // 7. Security rejection on .sh and graceful error on missing file
    const shRes = await client.request("tools/call", {
      name: "open_document",
      arguments: { path: blockedScript, app: "system" },
    });
    assert.equal(shRes.isError, true);
    assert.equal(shRes.structuredContent.ok, false);

    const missingRes = await client.request("tools/call", {
      name: "open_document",
      arguments: { path: path.join(fixturesDir, "missing.docx"), app: "system" },
    });
    assert.equal(missingRes.isError, true);
    assert.equal(missingRes.structuredContent.ok, false);

    // 8. set_default_app persistence
    const prefRes = await client.request("tools/call", {
      name: "set_default_app",
      arguments: { defaultApp: "wps" },
    });
    assert.equal(prefRes.structuredContent.defaultApp, "wps");
    const savedPrefs = JSON.parse(fs.readFileSync(path.join(dataDir, "preferences.json"), "utf8"));
    assert.equal(savedPrefs.defaultApp, "wps");

    // 9. scan_directory on fixturesDir
    const scanRes = await client.request("tools/call", {
      name: "scan_directory",
      arguments: { directory: fixturesDir },
    });
    assert.equal(scanRes.structuredContent.ok, true);
    assert.equal(scanRes.structuredContent.files.length, 3);
  } finally {
    await client.close();
  }
}

function verifyArchiveHygiene(archiveEntries, label) {
  assert.ok(archiveEntries.length > 0, `${label} archive is empty`);
  for (const entry of archiveEntries) {
    assert.equal(
      /(\/|^)(\.DS_Store|\._|src\/|node_modules\/|test|spec|fixture|\.env|\.data\/)/i.test(entry),
      false,
      `Forbidden entry found in ${label}: ${entry}`,
    );
  }
}

async function testFreshUserInstallerAndArchives() {
  if (!fs.existsSync(STAGED_DIR)) {
    throw new Error("release/office-opener not found. Run `npm run package` before `npm test`.");
  }

  const pluginJson = JSON.parse(fs.readFileSync(path.join(STAGED_DIR, "plugin.json"), "utf8"));
  const version = pluginJson.version;
  const zipPath = path.join(RELEASE_DIR, `office-opener-v${version}.zip`);
  const tarPath = path.join(RELEASE_DIR, `office-opener-v${version}.tar.gz`);
  const sumsPath = path.join(RELEASE_DIR, "SHA256SUMS.txt");

  assert.ok(fs.existsSync(zipPath), "Release zip missing");
  assert.ok(fs.existsSync(tarPath), "Release tar.gz missing");
  assert.ok(fs.existsSync(sumsPath), "SHA256SUMS.txt missing");

  const sumsContent = fs.readFileSync(sumsPath, "utf8");
  for (const archivePath of [zipPath, tarPath]) {
    const expectedHash = crypto.createHash("sha256").update(fs.readFileSync(archivePath)).digest("hex");
    assert.ok(
      sumsContent.includes(`${expectedHash}  ${path.basename(archivePath)}`),
      `SHA256 mismatch for ${path.basename(archivePath)}`,
    );
  }

  const zipEntries = execFileSync("unzip", ["-Z1", zipPath], { encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  verifyArchiveHygiene(zipEntries, "zip");

  const tarEntries = execFileSync("tar", ["-tzf", tarPath], { encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  verifyArchiveHygiene(tarEntries, "tar.gz");

  if (process.platform !== "win32") {
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "office-opener-home-"));
    try {
      execFileSync("/bin/bash", [path.join(STAGED_DIR, "install.sh")], {
        env: { ...process.env, HOME: tmpHome },
        stdio: "pipe",
      });

      const installedPluginDir = path.join(tmpHome, ".gemini", "config", "plugins", "office-opener");
      for (const rel of [
        "plugin.json",
        "mcp_config.json",
        "dist/server.cjs",
        "dist/app.html",
        "rules/AGENTS.md",
        "assets/logo.svg",
        "bin/start.sh",
        "LICENSE",
        "README.md",
        "README.zh-CN.md",
      ]) {
        assert.ok(fs.existsSync(path.join(installedPluginDir, rel)), `Missing installed file: ${rel}`);
      }

      const client = new StdioMcpClient(
        "/bin/bash",
        [path.join(installedPluginDir, "bin", "start.sh"), `--data-dir=${path.join(tmpHome, "data")}`],
        { OFFICE_OPENER_DRY_RUN: "1" },
      );
      try {
        const init = await client.request("initialize", {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "fresh-user-test", version: "1.0.0" },
        });
        assert.equal(init.serverInfo.name, "office-opener");
        client.notify("notifications/initialized", {});
        const tools = await client.request("tools/list");
        assert.ok(tools.tools.some((t) => t.name === "present_documents"));
      } finally {
        await client.close();
      }

      execFileSync("/bin/bash", [path.join(STAGED_DIR, "uninstall.sh")], {
        env: { ...process.env, HOME: tmpHome },
        stdio: "pipe",
      });
      assert.equal(fs.existsSync(installedPluginDir), false, "uninstall.sh did not remove plugin dir");
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true });
    }
  }
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "office-opener-test-"));
  const dataDir = path.join(tmpDir, "data");
  const fixturesDir = path.join(tmpDir, "fixtures");
  fs.mkdirSync(fixturesDir, { recursive: true });

  fs.writeFileSync(path.join(fixturesDir, "测试文档！！！（终稿）.docx"), "dummy docx bytes");
  fs.writeFileSync(path.join(fixturesDir, "架构说明.pdf"), "%PDF-1.4\n%dummy");
  fs.writeFileSync(path.join(fixturesDir, "产品演示.pptx"), "dummy pptx bytes");
  fs.writeFileSync(path.join(fixturesDir, "danger.sh"), "#!/bin/sh\necho nope\n");

  const serverCjs = fs.existsSync(STAGED_SERVER_CJS) ? STAGED_SERVER_CJS : LOCAL_SERVER_CJS;
  console.log(`Testing cross-platform node runtime: ${process.execPath} ${serverCjs}`);

  try {
    await runCoreMcpSuite(process.execPath, [serverCjs, `--data-dir=${dataDir}`], dataDir, fixturesDir);
    await testFreshUserInstallerAndArchives();
    console.log("All office-opener distribution & MCP tests passed!");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
