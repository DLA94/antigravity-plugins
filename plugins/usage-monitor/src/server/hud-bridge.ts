import { spawn, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { AgyQuotaClient, QuotaSnapshot } from "./agy-quota.js";
import type { LsMetadataClient } from "./ls-client.js";
import type { HudDisplayConfig, PanelThemeMode, StateStorage, StatsRange } from "./storage.js";
import type { HudPayload, TranscriptStore } from "./transcript-store.js";

export type HudAction = "show" | "hide" | "toggle_drawer" | "reset_positions" | "refresh_quota";

interface HudInboundMessage {
  type?: string;
  range?: StatsRange;
  hudOffsetFromBottomLeft?: { x: number; y: number };
  badgeOffsetFromBottomRight?: { x: number; y: number };
  showBadge?: boolean;
  showHud?: boolean;
  autoHideEnabled?: boolean;
  autoHideDelaySec?: number;
  hudWidth?: number;
  panelBgOpacity?: number;
  panelTheme?: PanelThemeMode;
  hudDisplay?: Partial<HudDisplayConfig>;
  refreshQuota?: boolean;
}

const POLL_INTERVAL_MS = 2_000;

/**
 * Spawns and bridges the native macOS `dist/usage-hud` process over stdin/stdout NDJSON.
 */
export class HudBridge {
  private child: ChildProcess | null = null;
  private timer: NodeJS.Timeout | null = null;
  private stdoutBuf = "";
  private lastFingerprint = "";
  private lastPayload: HudPayload | null = null;
  private snapshotSeq = 0;
  private lastSentSeq = 0;
  private disposed = false;
  private readonly pidFilePath: string;
  private readonly logFilePath: string;

  constructor(
    private readonly hudBinaryPath: string,
    private readonly dataDir: string,
    private readonly storage: StateStorage,
    private readonly store: TranscriptStore,
    private readonly lsClient: LsMetadataClient,
    private readonly quotaClient: AgyQuotaClient,
  ) {
    this.pidFilePath = path.join(this.dataDir, "hud.pid");
    this.logFilePath = path.join(this.dataDir, "hud.log");
  }

  isEnabled(): boolean {
    if (process.platform !== "darwin") return false;
    if (process.env.USAGE_MONITOR_DISABLE_HUD === "1") return false;
    if (process.env.USAGE_MONITOR_CHILD_AGY === "1") return false;
    if (this.dataDir.includes("antigravity-cli")) return false;
    if (process.argv.includes("--no-hud")) return false;
    return fs.existsSync(this.hudBinaryPath);
  }

  getHudPid(): number | null {
    return this.child?.pid ?? null;
  }

  private appendLog(line: string): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const ts = new Date().toISOString();
      fs.appendFileSync(this.logFilePath, `[${ts}] ${line}\n`, "utf8");
    } catch {
      // Best-effort log
    }
  }

  private terminateStaleHud(): void {
    try {
      const raw = fs.readFileSync(this.pidFilePath, "utf8").trim();
      const oldPid = Number(raw);
      if (Number.isInteger(oldPid) && oldPid > 1 && oldPid !== process.pid && oldPid !== this.child?.pid) {
        try {
          process.kill(oldPid, 0);
          process.kill(oldPid, "SIGTERM");
          this.appendLog(`Terminated stale usage-hud pid=${oldPid}`);
        } catch {
          // Already exited
        }
      }
    } catch {
      // No stale pid file
    }
  }

  private writePidFile(pid: number): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      fs.writeFileSync(this.pidFilePath, `${pid}\n`, "utf8");
    } catch {
      // Best-effort
    }
  }

  private removePidFileIfOwned(pid: number | undefined): void {
    if (!pid) return;
    try {
      const raw = fs.readFileSync(this.pidFilePath, "utf8").trim();
      if (Number(raw) === pid) {
        fs.unlinkSync(this.pidFilePath);
      }
    } catch {
      // Ignore
    }
  }

  async start(): Promise<void> {
    if (process.env.USAGE_MONITOR_CHILD_AGY === "1" || this.dataDir.includes("antigravity-cli")) {
      return;
    }
    // 1. Spawn native HUD immediately using cached/local data so MCP startup is non-blocking.
    await this.pushSnapshot(true, false, true);
    if (this.isEnabled()) {
      this.spawnChild();
      this.timer = setInterval(() => {
        void this.pushSnapshot(false, false);
      }, POLL_INTERVAL_MS);
    }

    // 2. Refresh live agy quota asynchronously in the background.
    void this.pushSnapshot(true, true).catch(() => {
      // Handled inside quotaClient
    });
  }

  private spawnChild(): void {
    if (this.disposed || this.child) return;
    this.terminateStaleHud();

    const proc = spawn(this.hudBinaryPath, [], {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env },
    });
    this.child = proc;
    if (proc.pid) {
      this.writePidFile(proc.pid);
      this.appendLog(`Spawned usage-hud pid=${proc.pid}`);
    }

    proc.stdout?.setEncoding("utf8");
    proc.stdout?.on("data", (chunk: string) => {
      this.stdoutBuf += chunk;
      let idx: number;
      while ((idx = this.stdoutBuf.indexOf("\n")) !== -1) {
        const line = this.stdoutBuf.slice(0, idx).trim();
        this.stdoutBuf = this.stdoutBuf.slice(idx + 1);
        if (!line) continue;
        this.handleHudMessage(line);
      }
    });

    proc.stderr?.setEncoding("utf8");
    proc.stderr?.on("data", (chunk: string) => {
      const trimmed = chunk.trim();
      if (trimmed) this.appendLog(`usage-hud stderr: ${trimmed}`);
    });

    proc.on("exit", (code, signal) => {
      this.appendLog(`usage-hud exited pid=${proc.pid ?? "?"} code=${code ?? "null"} signal=${signal ?? "null"}`);
      this.removePidFileIfOwned(proc.pid);
      if (this.child === proc) {
        this.child = null;
      }
    });

    if (this.lastPayload) {
      this.sendToChild({ type: "snapshot", payload: this.lastPayload });
    }
  }

  private handleHudMessage(line: string): void {
    let msg: HudInboundMessage;
    try {
      msg = JSON.parse(line) as HudInboundMessage;
    } catch {
      return;
    }

    if (msg.type === "set_range" && msg.range) {
      this.appendLog(`set_range -> ${msg.range}`);
      this.storage.updateState({ selectedRange: msg.range });
      void this.pushSnapshot(true, false, true);
      return;
    }

    if (msg.type === "save_layout") {
      const current = this.storage.getState();
      this.storage.updateState({
        ...(msg.hudOffsetFromBottomLeft ? { hudOffsetFromBottomLeft: msg.hudOffsetFromBottomLeft } : {}),
        ...(msg.badgeOffsetFromBottomRight ? { badgeOffsetFromBottomRight: msg.badgeOffsetFromBottomRight } : {}),
        ...(typeof msg.showBadge === "boolean" ? { showBadge: msg.showBadge } : {}),
        ...(typeof msg.showHud === "boolean" ? { showHud: msg.showHud } : {}),
        ...(typeof msg.autoHideEnabled === "boolean" ? { autoHideEnabled: msg.autoHideEnabled } : {}),
        ...(typeof msg.autoHideDelaySec === "number" ? { autoHideDelaySec: msg.autoHideDelaySec } : {}),
        ...(typeof msg.hudWidth === "number" ? { hudWidth: msg.hudWidth } : {}),
        ...(typeof msg.panelBgOpacity === "number" ? { panelBgOpacity: msg.panelBgOpacity } : {}),
        ...(msg.panelTheme ? { panelTheme: msg.panelTheme } : {}),
        ...(msg.hudDisplay && typeof msg.hudDisplay === "object"
          ? { hudDisplay: { ...current.hudDisplay, ...msg.hudDisplay } }
          : {}),
      });
      void this.pushSnapshot(true, false, true);
      return;
    }

    if (msg.type === "reset_layout") {
      this.storage.resetLayout();
      void this.pushSnapshot(true, false, true);
      return;
    }

    if (msg.type === "refresh_now") {
      void this.pushSnapshot(true, Boolean(msg.refreshQuota));
    }
  }

  async pushSnapshot(forceSend: boolean, forceQuota: boolean, cachedQuotaOnly = false): Promise<HudPayload> {
    const seq = ++this.snapshotSeq;
    const lsMeta = cachedQuotaOnly
      ? this.lsClient.getCachedMetadataMap()
      : await this.lsClient.getMetadataMap();
    let layout = this.storage.getState();
    const snap = this.store.buildSnapshot({ layout, lsMeta });

    if (
      snap.trackedConversationId &&
      snap.trackedConversationId !== layout.lastTrackedConversationId
    ) {
      layout = this.storage.updateState({
        lastTrackedConversationId: snap.trackedConversationId,
      });
    }

    const quota: QuotaSnapshot = cachedQuotaOnly
      ? this.quotaClient.getCachedQuota(snap.trackedModelFamily, snap.trackedModelId)
      : await this.quotaClient.getQuota(snap.trackedModelFamily, snap.trackedModelId, forceQuota);

    // Re-check layout after async quota refresh; if selectedRange changed while awaiting, rebuild fast with latest layout.
    const latestLayout = this.storage.getState();
    const finalLayout = latestLayout;
    const finalSnap =
      latestLayout.selectedRange !== layout.selectedRange
        ? this.store.buildSnapshot({ layout: latestLayout, lsMeta })
        : snap;

    const fp = crypto
      .createHash("sha256")
      .update(`${finalSnap.dataHash}|${quota.fetchedAtMs}:${quota.status}:${quota.stale ? 1 : 0}`)
      .digest("hex")
      .slice(0, 20);

    const payload: HudPayload = {
      fingerprint: fp,
      generatedAt: Date.now(),
      trackedSession: finalSnap.trackedSession,
      todaySummary: finalSnap.todaySummary,
      rangeStats: finalSnap.rangeStats,
      quota,
      layout: finalLayout,
    };

    if (seq < this.lastSentSeq) {
      return this.lastPayload ?? payload;
    }

    this.lastPayload = payload;
    if (forceSend || fp !== this.lastFingerprint) {
      this.lastSentSeq = seq;
      this.lastFingerprint = fp;
      this.sendToChild({ type: "snapshot", payload });
    }
    return payload;
  }

  async performAction(action: HudAction, range?: StatsRange): Promise<HudPayload> {
    if (range) {
      this.storage.updateState({ selectedRange: range });
    }

    if (action === "show") {
      this.storage.updateState({ showHud: true });
    } else if (action === "hide") {
      this.storage.updateState({ showHud: false });
    } else if (action === "reset_positions") {
      this.storage.resetLayout();
    }

    const payload = await this.pushSnapshot(true, action === "refresh_quota");
    if (action === "toggle_drawer") {
      this.sendToChild({ type: "control", action: "toggle_drawer" });
    } else if (action === "reset_positions") {
      this.sendToChild({ type: "control", action: "reset_positions" });
    } else if (action === "show") {
      this.sendToChild({ type: "control", action: "show" });
    } else if (action === "hide") {
      this.sendToChild({ type: "control", action: "hide" });
    }
    return payload;
  }

  getLastPayload(): HudPayload | null {
    return this.lastPayload;
  }

  private sendToChild(msg: unknown): void {
    if (!this.child || !this.child.stdin || this.child.stdin.destroyed) return;
    try {
      this.child.stdin.write(JSON.stringify(msg) + "\n");
    } catch {
      // Ignore broken pipe
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.child) {
      const pid = this.child.pid;
      try {
        this.child.stdin?.end();
      } catch {
        // Ignore
      }
      try {
        this.child.kill("SIGTERM");
      } catch {
        // Ignore
      }
      this.removePidFileIfOwned(pid);
      this.child = null;
    }
  }
}

export function resolveHudBinaryPath(baseDir: string): string {
  const custom = process.env.USAGE_MONITOR_HUD_BIN?.trim();
  if (custom) return path.resolve(custom);
  return path.join(baseDir, "usage-hud");
}
