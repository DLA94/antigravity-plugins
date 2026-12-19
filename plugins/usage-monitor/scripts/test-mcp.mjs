import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const RELEASE_DIR = path.resolve("release");
const STAGED_DIR = path.join(RELEASE_DIR, "usage-monitor");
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

function writeTranscript(brainDir, convId, lines) {
  const logsDir = path.join(brainDir, convId, ".system_generated", "logs");
  fs.mkdirSync(logsDir, { recursive: true });
  const filePath = path.join(logsDir, "transcript.jsonl");
  fs.writeFileSync(filePath, lines.map((l) => JSON.stringify(l)).join("\n") + "\n", "utf8");
  return filePath;
}

function createMockAgy(dir, mode) {
  const binPath = path.join(dir, `mock-agy-${mode}.sh`);
  if (mode === "ok") {
    fs.writeFileSync(
      binPath,
      `#!/bin/bash
cat <<'JSON'
{
  "status": "SUCCESS",
  "command": {
    "name": "usage",
    "data": {
      "groups": [
        {
          "name": "Gemini Models",
          "description": "Models within this group: Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen",
          "buckets": [
            { "id": "gemini-weekly", "window": "weekly", "remaining_fraction": 0.4347, "reset_time": "2026-12-21T08:04:47Z" },
            { "id": "gemini-5h", "window": "5h", "remaining_fraction": 0.6953, "reset_time": "2026-12-17T13:11:15Z" }
          ]
        },
        {
          "name": "Claude and GPT models",
          "description": "Models within this group: Claude Opus 5.5, Claude Sonnet 5.5",
          "buckets": [
            { "id": "3p-weekly", "window": "weekly", "remaining_fraction": 0, "reset_time": "2026-12-23T02:00:11Z" },
            { "id": "3p-5h", "window": "5h", "disabled": true, "remaining_fraction": 0 }
          ]
        }
      ]
    }
  }
}
JSON
`,
      { mode: 0o755 },
    );
  } else if (mode === "eof") {
    fs.writeFileSync(
      binPath,
      `#!/bin/bash
echo 'Error: Eligibility check failed: Post "https://daily-cloudcode-pa.googleapis.com/v1internal:loadCodeAssist": EOF' >&2
exit 1
`,
      { mode: 0o755 },
    );
  } else {
    fs.writeFileSync(
      binPath,
      `#!/bin/bash
echo "Not authenticated. Please sign in." >&2
exit 1
`,
      { mode: 0o755 },
    );
  }
  return binPath;
}

async function runCoreSuite(serverPath, tmpRoot) {
  const dataDir = path.join(tmpRoot, "data");
  const brainDir = path.join(tmpRoot, "brain");
  const mockBinDir = path.join(tmpRoot, "mock-bin");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(mockBinDir, { recursive: true });

  const mockAgyOk = createMockAgy(mockBinDir, "ok");
  const mockAgyEof = createMockAgy(mockBinDir, "eof");
  const mockAgyAuthFail = createMockAgy(mockBinDir, "fail");

  const now = Date.now();
  const recentIso = new Date(now - 5_000).toISOString();
  const oldIdleIso = new Date(now - 600_000).toISOString();
  const newerIdleIso = new Date(now - 300_000).toISOString();
  const fiveDaysAgoIso = new Date(now - 5 * 24 * 3600 * 1000).toISOString();
  const twentyDaysAgoIso = new Date(now - 20 * 24 * 3600 * 1000).toISOString();

  // Session A: currently running (recent USER_INPUT / tool call)
  const convA = "aaaa1111-2222-3333-4444-555555555555";
  writeTranscript(brainDir, convA, [
    {
      step_index: 0,
      type: "USER_INPUT",
      status: "DONE",
      created_at: recentIso,
      content: "<USER_REQUEST>Session A running</USER_REQUEST>",
    },
    {
      step_index: 1,
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: recentIso,
      model: "gemini-4-neon-high",
      input_tokens: 45200,
      cache_read_tokens: 30000,
      output_tokens: 800,
      tool_calls: [{ name: "read_file" }],
    },
  ]);

  // Session B: idle (even if appended later, starts idle)
  const convB = "bbbb1111-2222-3333-4444-555555555555";
  const pathB = writeTranscript(brainDir, convB, [
    {
      step_index: 0,
      type: "USER_INPUT",
      status: "DONE",
      created_at: newerIdleIso,
      content: "Session B idle",
    },
    {
      step_index: 1,
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: newerIdleIso,
      model: "claude-sonnet-4-5",
      input_tokens: 20000,
      cache_read_tokens: 10000,
      output_tokens: 400,
      tool_calls: [],
    },
  ]);

  // Historical sessions (5d & 20d ago)
  writeTranscript(brainDir, "cccc1111-2222-3333-4444-555555555555", [
    {
      step_index: 0,
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: fiveDaysAgoIso,
      model: "gemini-4-hydrogen",
      input_tokens: 15000,
      cache_read_tokens: 5000,
      output_tokens: 300,
      tool_calls: [],
    },
  ]);
  writeTranscript(brainDir, "dddd1111-2222-3333-4444-555555555555", [
    {
      step_index: 0,
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: twentyDaysAgoIso,
      model: "gpt-5",
      input_tokens: 12000,
      cache_read_tokens: 0,
      output_tokens: 250,
      tool_calls: [],
    },
  ]);

  // 1. Test with mock agy OK + verify ZERO sidebar/aux_pane entrypoints
  const client = new StdioMcpClient(process.execPath, [serverPath, `--data-dir=${dataDir}`], {
    USAGE_MONITOR_DISABLE_HUD: "1",
    USAGE_MONITOR_BRAIN_DIRS: brainDir,
    USAGE_MONITOR_DATA_DIR: dataDir,
    USAGE_MONITOR_AGY_BIN: mockAgyOk,
    ANTIGRAVITY_LS_ADDRESS: "",
    ANTIGRAVITY_CSRF_TOKEN: "",
  });

  try {
    const init = await client.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "usage-monitor-test", version: "1.0.0" },
    });
    assert.equal(init.serverInfo.name, "usage-monitor");
    client.notify("notifications/initialized", {});

    const toolsRes = await client.request("tools/list");
    assert.equal(toolsRes.tools.length, 1);
    assert.equal(toolsRes.tools[0].name, "usage_hud_control");
    assert.equal(toolsRes.tools[0]._meta?.ui?.resourceUri, undefined);
    assert.equal(toolsRes.tools[0]._meta?.["com.google.antigravity/ui"]?.entrypoints, undefined);

    // Confirm resources/list does not expose any ui:// sidebar resource
    if (init.capabilities?.resources) {
      const resList = await client.request("resources/list");
      assert.equal(resList.resources.length, 0);
    }

    const resA = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status" },
    })).structuredContent;

    assert.equal(resA.trackedSession.id, convA);
    assert.equal(resA.trackedSession.runState, "running");
    assert.equal(resA.trackedSession.currentContextTokens, 75200);
    assert.equal(resA.trackedSession.cacheHitRate, 39.9);
    assert.ok(resA.todaySummary.cacheHitRate <= 100);
    assert.equal(resA.todaySummary.uncachedInputTokens, 45200 + 20000);
    assert.equal(resA.quota.status, "connected");
    assert.equal(resA.quota.primaryGroup.description, "Gemini Models");
    assert.equal(resA.quota.primaryGroup.buckets[0].label, "5h");
    assert.equal(resA.quota.primaryGroup.buckets[0].remainingPct, 69.5);
    assert.equal(resA.quota.primaryGroup.buckets[1].label, "周");
    assert.equal(resA.quota.primaryGroup.buckets[1].remainingPct, 43.5);
    assert.equal(resA.layout.autoHideDelaySec, 3);
    assert.equal(resA.layout.hudWidth, 242);
    assert.equal(resA.layout.panelBgOpacity, 85);
    assert.equal(resA.layout.panelTheme, "antigravity");
    assert.deepEqual(resA.layout.hudDisplay, {
      showContext: true,
      showGeminiQuota: true,
      showClaudeQuota: true,
      show5hQuota: true,
      showWeeklyQuota: true,
      showResetTime: true,
      showTodayUsage: true,
      showTodayCache: true,
    });

    // Make Session A idle by rewriting with old timestamp -> NO session running -> MUST HOLD Session A!
    writeTranscript(brainDir, convA, [
      {
        step_index: 0,
        type: "USER_INPUT",
        status: "DONE",
        created_at: oldIdleIso,
        content: "<USER_REQUEST>Session A idle now</USER_REQUEST>",
      },
      {
        step_index: 1,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: oldIdleIso,
        model: "gemini-4-neon-high",
        input_tokens: 45200,
        cache_read_tokens: 30000,
        output_tokens: 800,
        tool_calls: [],
      },
    ]);

    const holdRes = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status" },
    })).structuredContent;
    assert.equal(holdRes.trackedSession.id, convA, "Must hold previous session when all sessions are idle");
    assert.equal(holdRes.trackedSession.runState, "idle");

    // Append partial UTF-8 line then complete it on Session B -> Session B becomes running and switches!
    const lineB = Buffer.from(
      JSON.stringify({
        step_index: 2,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: new Date().toISOString(),
        model: "claude-sonnet-4-5",
        input_tokens: 55000,
        cache_read_tokens: 25000,
        output_tokens: 600,
        tool_calls: [{ name: "write_file" }],
      }) + "\n",
      "utf8",
    );
    const half = Math.floor(lineB.length / 2);
    fs.appendFileSync(pathB, lineB.subarray(0, half));
    await client.request("tools/call", { name: "usage_hud_control", arguments: { action: "status" } });
    fs.appendFileSync(pathB, lineB.subarray(half));

    const switchRes = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status", range: "7d" },
    })).structuredContent;
    assert.equal(switchRes.trackedSession.id, convB);
    assert.equal(switchRes.trackedSession.runState, "running");
    assert.equal(switchRes.trackedSession.currentContextTokens, 80000);
    assert.equal(switchRes.quota.primaryGroup.description, "Claude and GPT models");
    assert.equal(switchRes.quota.primaryGroup.buckets[0].disabled, true);
    assert.equal(switchRes.rangeStats.range, "7d");
    assert.equal(switchRes.rangeStats.summary.plannerCalls, 4);

    const range14d = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status", range: "14d" },
    })).structuredContent;
    assert.equal(range14d.rangeStats.range, "14d");
    assert.equal(range14d.rangeStats.trend.length, 14);
    assert.equal(range14d.rangeStats.summary.plannerCalls, 4);
    let sumModelTok = 0;
    let sumModelCalls = 0;
    let sumModelUncached = 0;
    let sumModelCache = 0;
    let sumModelOut = 0;
    for (const b of range14d.rangeStats.trend) {
      assert.ok(b.byModel && typeof b.byModel === "object");
      for (const m of Object.values(b.byModel)) {
        sumModelTok += m.totalTokens;
        sumModelCalls += m.calls;
        sumModelUncached += m.uncachedInputTokens;
        sumModelCache += m.cacheReadTokens;
        sumModelOut += m.outputTokens;
      }
    }
    assert.equal(sumModelTok, range14d.rangeStats.summary.totalTokens);
    assert.equal(sumModelCalls, range14d.rangeStats.summary.plannerCalls);
    assert.equal(sumModelUncached, range14d.rangeStats.summary.uncachedInputTokens);
    assert.equal(sumModelCache, range14d.rangeStats.summary.cacheReadTokens);
    assert.equal(sumModelOut, range14d.rangeStats.summary.outputTokens);

    const range30d = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status", range: "30d" },
    })).structuredContent;
    assert.equal(range30d.rangeStats.summary.plannerCalls, 5);
    assert.equal(range30d.rangeStats.models.length, 4);
    const neonBefore = range30d.rangeStats.models.find((m) => m.modelId === "gemini-4-neon");
    assert.ok(neonBefore, "gemini-4-neon-high should normalize to gemini-4-neon");
    assert.equal(neonBefore.displayName, "Gemini 4 Neon");
    assert.ok(
      range30d.rangeStats.trend.some((b) => Boolean(b.byModel?.["gemini-4-neon"])),
      "trend byModel should use normalized key gemini-4-neon",
    );

    // Verify thinking-effort variants merge into unified base models
    writeTranscript(brainDir, "eeee1111-2222-3333-4444-555555555555", [
      {
        step_index: 0,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: fiveDaysAgoIso,
        model: "gemini-4-neon-medium",
        input_tokens: 10000,
        cache_read_tokens: 5000,
        output_tokens: 200,
        tool_calls: [],
      },
      {
        step_index: 1,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: fiveDaysAgoIso,
        model: "claude-opus-5-5-medium",
        input_tokens: 8000,
        cache_read_tokens: 2000,
        output_tokens: 100,
        tool_calls: [],
      },
      {
        step_index: 2,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: fiveDaysAgoIso,
        model: "claude-opus-5-5-high",
        input_tokens: 12000,
        cache_read_tokens: 4000,
        output_tokens: 300,
        tool_calls: [],
      },
      {
        step_index: 3,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: fiveDaysAgoIso,
        model: "gemini-4-hydrogen-tiered",
        input_tokens: 10000,
        cache_read_tokens: 2000,
        output_tokens: 200,
        tool_calls: [],
      },
      {
        step_index: 4,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: fiveDaysAgoIso,
        model: "gemini-4-hydrogen-tiered-medium",
        input_tokens: 20000,
        cache_read_tokens: 5000,
        output_tokens: 500,
        tool_calls: [],
      },
    ]);

    const merged30d = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status", range: "30d" },
    })).structuredContent;
    const neonMerged = merged30d.rangeStats.models.find((m) => m.modelId === "gemini-4-neon");
    assert.ok(neonMerged);
    assert.equal(neonMerged.calls, 2);
    assert.equal(neonMerged.totalTokens, 76000 + 15200);
    const neonBucketTokens = merged30d.rangeStats.trend.reduce(
      (acc, b) => acc + (b.byModel?.["gemini-4-neon"]?.totalTokens ?? 0),
      0,
    );
    assert.equal(neonBucketTokens, neonMerged.totalTokens);

    const claudeOpusMerged = merged30d.rangeStats.models.find((m) => m.modelId === "claude-opus-5-5");
    assert.ok(claudeOpusMerged);
    assert.equal(claudeOpusMerged.displayName, "Claude Opus 5 5");
    assert.equal(claudeOpusMerged.calls, 2);
    assert.equal(claudeOpusMerged.totalTokens, 10100 + 16300);

    const hydrogenMerged = merged30d.rangeStats.models.find((m) => m.modelId === "gemini-4-hydrogen");
    assert.ok(hydrogenMerged);
    assert.equal(hydrogenMerged.displayName, "Gemini 4 Hydrogen");
    assert.equal(hydrogenMerged.calls, 3);
    assert.equal(hydrogenMerged.totalTokens, 20300 + 12200 + 25500);

    assert.ok(
      !merged30d.rangeStats.models.some((m) => /-(high|medium|tiered)$/i.test(m.modelId)),
      "effort and tiered suffixes must not appear in aggregated modelIds",
    );
  } finally {
    await client.close();
  }

  // 2. Test transient EOF preserves last good disk-cached quota (stale: true)
  const clientEof = new StdioMcpClient(process.execPath, [serverPath, `--data-dir=${dataDir}`], {
    USAGE_MONITOR_DISABLE_HUD: "1",
    USAGE_MONITOR_BRAIN_DIRS: brainDir,
    USAGE_MONITOR_DATA_DIR: dataDir,
    USAGE_MONITOR_AGY_BIN: mockAgyEof,
  });
  try {
    await clientEof.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "usage-monitor-eof-test", version: "1.0.0" },
    });
    clientEof.notify("notifications/initialized", {});
    const res = (await clientEof.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "refresh_quota" },
    })).structuredContent;
    assert.equal(res.quota.status, "connected");
    assert.equal(res.quota.stale, true);
    assert.ok(res.quota.groups.length > 0);
  } finally {
    await clientEof.close();
  }

  // 3. Test graceful degradation when agy is not logged in
  const clientFail = new StdioMcpClient(process.execPath, [serverPath, `--data-dir=${dataDir}`], {
    USAGE_MONITOR_DISABLE_HUD: "1",
    USAGE_MONITOR_BRAIN_DIRS: brainDir,
    USAGE_MONITOR_DATA_DIR: dataDir,
    USAGE_MONITOR_AGY_BIN: mockAgyAuthFail,
  });
  try {
    await clientFail.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "usage-monitor-auth-test", version: "1.0.0" },
    });
    clientFail.notify("notifications/initialized", {});
    const res = (await clientFail.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "refresh_quota" },
    })).structuredContent;
    assert.equal(res.quota.status, "not_logged_in");
    assert.equal(res.trackedSession.id, convB);
  } finally {
    await clientFail.close();
  }

  // 3. Test graceful degradation when agy is not installed
  const clientMissing = new StdioMcpClient(process.execPath, [serverPath, `--data-dir=${dataDir}`], {
    USAGE_MONITOR_DISABLE_HUD: "1",
    USAGE_MONITOR_BRAIN_DIRS: brainDir,
    USAGE_MONITOR_DATA_DIR: dataDir,
    USAGE_MONITOR_AGY_BIN: path.join(mockBinDir, "nonexistent-agy"),
  });
  try {
    await clientMissing.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "usage-monitor-missing-test", version: "1.0.0" },
    });
    clientMissing.notify("notifications/initialized", {});
    const res = (await clientMissing.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "refresh_quota" },
    })).structuredContent;
    assert.equal(res.quota.status, "not_installed");
  } finally {
    await clientMissing.close();
  }
}

function testNativeHudBinary() {
  if (process.platform !== "darwin") return;
  const hudBin = fs.existsSync(path.join(STAGED_DIR, "dist", "usage-hud"))
    ? path.join(STAGED_DIR, "dist", "usage-hud")
    : path.resolve("dist/usage-hud");
  assert.ok(fs.existsSync(hudBin), "dist/usage-hud missing on macOS");
  const out = execFileSync(hudBin, ["--self-test"], { encoding: "utf8" });
  const parsed = JSON.parse(out.trim());
  assert.equal(parsed.ok, true);
  assert.equal(parsed.binary, "usage-hud");
}

function testReleaseAndInstaller() {
  if (!fs.existsSync(STAGED_DIR)) return;
  const pkg = JSON.parse(fs.readFileSync(path.resolve("plugin.json"), "utf8"));
  const version = pkg.version || "1.0.0";
  const zipPath = path.join(RELEASE_DIR, `usage-monitor-v${version}.zip`);
  const tarPath = path.join(RELEASE_DIR, `usage-monitor-v${version}.tar.gz`);
  const sumsPath = path.join(RELEASE_DIR, "SHA256SUMS.txt");

  assert.ok(fs.existsSync(zipPath), "Release zip missing");
  assert.ok(fs.existsSync(tarPath), "Release tar.gz missing");
  const sums = fs.readFileSync(sumsPath, "utf8");
  for (const file of [zipPath, tarPath]) {
    const digest = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    assert.ok(sums.includes(`${digest}  ${path.basename(file)}`));
  }

  if (process.platform !== "win32") {
    const tmpWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), "um-install-test-"));
    try {
      execFileSync("bash", [path.join(STAGED_DIR, "install.sh"), "--workspace", tmpWorkspace], { stdio: "pipe" });
      const installed = path.join(tmpWorkspace, ".agents", "plugins", "usage-monitor");
      assert.ok(fs.existsSync(path.join(installed, "plugin.json")));
      assert.ok(fs.existsSync(path.join(installed, "mcp_config.json")));
      assert.ok(fs.existsSync(path.join(installed, "dist", "server.cjs")));
      if (process.platform === "darwin") {
        assert.ok(fs.existsSync(path.join(installed, "dist", "usage-hud")));
      }
      execFileSync("bash", [path.join(STAGED_DIR, "uninstall.sh"), "--workspace", tmpWorkspace], { stdio: "pipe" });
      assert.ok(!fs.existsSync(installed));
    } finally {
      fs.rmSync(tmpWorkspace, { recursive: true, force: true });
    }
  }
}

async function runHeliumSuite(serverPath, tmpRoot) {
  const heliumDir = path.join(tmpRoot, "helium-suite");
  const brainDir = path.join(heliumDir, "brain");
  const dataDir = path.join(heliumDir, "data");
  const mockBinDir = path.join(heliumDir, "bin");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(mockBinDir, { recursive: true });

  const mockAgyOk = createMockAgy(mockBinDir, "ok");

  const now = Date.now();
  const recentIso = new Date(now - 5_000).toISOString();
  const olderIso = new Date(now - 600_000).toISOString();

  writeTranscript(brainDir, "he111111-2222-3333-4444-555555555555", [
    {
      step_index: 0,
      type: "USER_INPUT",
      status: "DONE",
      created_at: recentIso,
      content: "Test helium active",
    },
    {
      step_index: 1,
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: recentIso,
      model: "gemini-helium-high",
      input_tokens: 165100,
      cache_read_tokens: 0,
      output_tokens: 500,
      tool_calls: [{ name: "read_file" }],
    },
  ]);

  writeTranscript(brainDir, "he222222-2222-3333-4444-555555555555", [
    {
      step_index: 0,
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: olderIso,
      model: "gemini-helium-medium",
      input_tokens: 10000,
      cache_read_tokens: 5000,
      output_tokens: 200,
      tool_calls: [],
    },
  ]);

  const client = new StdioMcpClient(process.execPath, [serverPath, `--data-dir=${dataDir}`], {
    USAGE_MONITOR_DISABLE_HUD: "1",
    USAGE_MONITOR_BRAIN_DIRS: brainDir,
    USAGE_MONITOR_DATA_DIR: dataDir,
    USAGE_MONITOR_AGY_BIN: mockAgyOk,
    ANTIGRAVITY_LS_ADDRESS: "",
    ANTIGRAVITY_CSRF_TOKEN: "",
  });

  try {
    await client.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "usage-monitor-helium-test", version: "1.0.0" },
    });
    client.notify("notifications/initialized", {});

    const res = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status", range: "1d" },
    })).structuredContent;

    assert.equal(res.trackedSession.modelId, "gemini-helium-high");
    assert.equal(res.trackedSession.modelDisplayName, "Gemini Helium (High)");
    assert.equal(res.trackedSession.contextLimit, 1_000_000);
    assert.equal(res.trackedSession.isEstimatedLimit, false);
    assert.equal(res.trackedSession.quotaFamily, "gemini");
    assert.equal(res.trackedSession.contextPct, 16.5);
    assert.equal(res.quota.primaryGroup.description, "Gemini Models");

    const heliumMerged = res.rangeStats.models.find((m) => m.modelId === "gemini-helium");
    assert.ok(heliumMerged, "gemini-helium-high and gemini-helium-medium should merge into gemini-helium");
    assert.equal(heliumMerged.displayName, "Gemini Helium");
    assert.equal(heliumMerged.calls, 2);
    assert.equal(heliumMerged.totalTokens, 165600 + 15200);

    // Future unnumbered Gemini codename should hit generic fallback rule (1M / gemini)
    writeTranscript(brainDir, "ar111111-2222-3333-4444-555555555555", [
      {
        step_index: 0,
        type: "USER_INPUT",
        status: "DONE",
        created_at: new Date().toISOString(),
        content: "Test generic gemini codename",
      },
      {
        step_index: 1,
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: new Date().toISOString(),
        model: "gemini-argon-high",
        input_tokens: 120000,
        cache_read_tokens: 0,
        output_tokens: 400,
        tool_calls: [{ name: "read_file" }],
      },
    ]);

    const argonRes = (await client.request("tools/call", {
      name: "usage_hud_control",
      arguments: { action: "status", range: "1d" },
    })).structuredContent;

    assert.equal(argonRes.trackedSession.modelId, "gemini-argon-high");
    assert.equal(argonRes.trackedSession.modelDisplayName, "Gemini Argon High");
    assert.equal(argonRes.trackedSession.contextLimit, 1_000_000);
    assert.equal(argonRes.trackedSession.isEstimatedLimit, false);
    assert.equal(argonRes.trackedSession.quotaFamily, "gemini");
    assert.equal(argonRes.quota.primaryGroup.description, "Gemini Models");
  } finally {
    await client.close();
  }
}

async function main() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "usage-monitor-test-"));
  try {
    const serverPath = fs.existsSync(STAGED_SERVER_CJS) ? STAGED_SERVER_CJS : LOCAL_SERVER_CJS;
    await runCoreSuite(serverPath, tmpRoot);
    await runHeliumSuite(serverPath, tmpRoot);
    testNativeHudBinary();
    testReleaseAndInstaller();
    console.log("All usage-monitor tests passed (zero sidebar entrypoints, active-only tracking, mock agy quota, native HUD binary).");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
