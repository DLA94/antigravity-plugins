import os from "node:os";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { AgyQuotaClient } from "./agy-quota.js";
import { HudBridge, resolveHudBinaryPath, type HudAction } from "./hud-bridge.js";
import { LsMetadataClient } from "./ls-client.js";
import { StateStorage, type StatsRange } from "./storage.js";
import { TranscriptStore } from "./transcript-store.js";

function parseDataDirFromArgv(argv: string[]): string {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--data-dir=")) {
      const val = arg.slice("--data-dir=".length).trim();
      if (val) return path.resolve(val);
    }
    if (arg === "--data-dir" && argv[i + 1]) {
      const val = argv[i + 1].trim();
      if (val) return path.resolve(val);
    }
  }
  if (process.env.USAGE_MONITOR_DATA_DIR?.trim()) {
    return path.resolve(process.env.USAGE_MONITOR_DATA_DIR.trim());
  }
  return path.join(os.homedir(), ".gemini", "config", "plugins", "usage-monitor", ".data");
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

async function main() {
  const dataDir = parseDataDirFromArgv(process.argv.slice(2));
  const storage = new StateStorage(dataDir);
  const store = new TranscriptStore();
  const lsClient = new LsMetadataClient();
  const quotaClient = new AgyQuotaClient(dataDir);
  const hudBridge = new HudBridge(
    resolveHudBinaryPath(__dirname),
    dataDir,
    storage,
    store,
    lsClient,
    quotaClient,
  );

  const server = new McpServer({
    name: "usage-monitor",
    version: "1.1.0",
  });

  // Plain non-UI tool: NEVER registers aux_pane or global entrypoints.
  server.registerTool(
    "usage_hud_control",
    {
      title: "控制 Usage Monitor 悬浮面板",
      description:
        "查看或控制 macOS 原生 Usage Monitor 悬浮面板（显隐、展开右侧 1天/7天/14天/30天统计抽屉、重置位置、刷新官方配额）。",
      inputSchema: {
        action: z
          .enum(["status", "show", "hide", "toggle_drawer", "reset_positions", "refresh_quota"])
          .default("status")
          .describe("操作类型"),
        range: z.enum(["1d", "7d", "14d", "30d"]).optional().describe("可选：切换统计周期（1d / 7d / 14d / 30d）"),
      },
    },
    async ({ action, range }) => {
      if (action === "status" && range) {
        storage.updateState({ selectedRange: range as StatsRange });
      }
      const payload =
        action === "status"
          ? await hudBridge.pushSnapshot(Boolean(range), false)
          : await hudBridge.performAction(action as HudAction, range as StatsRange | undefined);

      const active = payload.trackedSession;
      const quotaSummary =
        payload.quota.status === "connected" && payload.quota.primaryGroup
          ? payload.quota.primaryGroup.buckets.map((b) => `${b.label}:${b.remainingPct}%`).join(" ")
          : payload.quota.status;

      const text = active
        ? `HUD 状态：模型 ${active.modelDisplayName} (${active.runState}) · Ctx ${formatCompact(active.currentContextTokens)}/${formatCompact(active.contextLimit)} (${active.contextPct}%) · 配额 [${quotaSummary}] · 今日 ${formatCompact(payload.todaySummary.totalTokens)} tokens`
        : `HUD 状态：暂无活动会话 · 配额 [${quotaSummary}]`;

      return {
        content: [{ type: "text", text }],
        structuredContent: {
          hudActive: hudBridge.isEnabled(),
          hudPid: hudBridge.getHudPid(),
          ...payload,
        },
      };
    },
  );

  const cleanup = () => {
    hudBridge.dispose();
  };
  process.on("exit", cleanup);
  process.on("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });
  process.stdin.on("end", cleanup);
  process.stdin.on("close", cleanup);

  await hudBridge.start();

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("[usage-monitor] Fatal server error:", err);
  process.exit(1);
});
