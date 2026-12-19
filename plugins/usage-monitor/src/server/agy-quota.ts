import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { QuotaFamily } from "./model-limits.js";

const execFileAsync = promisify(execFile);

export interface QuotaBucket {
  id: string;
  label: string;
  remainingPct: number;
  resetTimeIso: string | null;
  disabled?: boolean;
}

export interface QuotaGroup {
  id: string;
  description: string;
  buckets: QuotaBucket[];
}

export interface QuotaSnapshot {
  status: "connected" | "not_installed" | "not_logged_in" | "error";
  agyPath: string | null;
  fetchedAtMs: number;
  error?: string;
  stale?: boolean;
  groups: QuotaGroup[];
  primaryGroup: QuotaGroup | null;
}

const QUOTA_CACHE_TTL_MS = 60_000;
const EXEC_TIMEOUT_MS = 15_000;
const RETRY_DELAY_MS = 1_200;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isExecutableFile(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function locateAgyBinary(): string | null {
  const override = process.env.USAGE_MONITOR_AGY_BIN?.trim();
  if (override) {
    return isExecutableFile(override) ? override : null;
  }

  const home = os.homedir();
  const candidates = [
    path.join(home, ".local", "bin", "agy"),
    "/opt/homebrew/bin/agy",
    "/usr/local/bin/agy",
  ];
  for (const candidate of candidates) {
    if (isExecutableFile(candidate)) return candidate;
  }

  const pathDirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  for (const dir of pathDirs) {
    const candidate = path.join(dir, process.platform === "win32" ? "agy.exe" : "agy");
    if (isExecutableFile(candidate)) return candidate;
  }

  return null;
}

function normalizeBucketLabel(id: string): string {
  const lower = id.toLowerCase();
  if (lower.includes("5h") || lower.includes("hour") || lower.includes("short")) return "5h";
  if (lower.includes("week") || lower.includes("7d")) return "周";
  return id;
}

function parseQuotaGroups(rawJson: unknown): QuotaGroup[] {
  if (!rawJson || typeof rawJson !== "object") return [];
  const root = rawJson as Record<string, unknown>;
  const commandObj =
    root.command && typeof root.command === "object"
      ? (root.command as Record<string, unknown>)
      : null;
  const commandData =
    commandObj?.data && typeof commandObj.data === "object"
      ? (commandObj.data as Record<string, unknown>)
      : null;
  const data = (
    commandData ||
    (root.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : root)
  ) as Record<string, unknown>;
  const rawGroups = Array.isArray(data.groups) ? data.groups : [];

  const groups: QuotaGroup[] = [];
  for (const item of rawGroups) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    const id = String(obj.id || name || "").trim();
    const description = name || String(obj.description || id || "Quota Group").trim();
    const rawBuckets = Array.isArray(obj.buckets) ? obj.buckets : [];

    const buckets: QuotaBucket[] = [];
    for (const b of rawBuckets) {
      if (!b || typeof b !== "object") continue;
      const bObj = b as Record<string, unknown>;
      const bId = String(bObj.id || bObj.window || "").trim() || "quota";
      const windowStr = typeof bObj.window === "string" ? bObj.window.trim() : "";
      const disabled = Boolean(bObj.disabled);
      const rawFraction =
        typeof bObj.remaining_fraction === "number"
          ? bObj.remaining_fraction
          : typeof bObj.remainingFraction === "number"
            ? bObj.remainingFraction
            : null;
      if (rawFraction === null || !Number.isFinite(rawFraction)) continue;

      const clamped = Math.max(0, Math.min(1, rawFraction));
      const remainingPct = disabled ? 0 : Number((clamped * 100).toFixed(1));
      const rawReset =
        typeof bObj.reset_time === "string"
          ? bObj.reset_time
          : typeof bObj.resetTime === "string"
            ? bObj.resetTime
            : null;

      buckets.push({
        id: bId,
        label: normalizeBucketLabel(windowStr || bId),
        remainingPct,
        resetTimeIso: rawReset && !rawReset.startsWith("1970-01-01") ? rawReset : null,
        ...(disabled ? { disabled: true } : {}),
      });
    }

    buckets.sort((a, b) => {
      const rank = (lbl: string) => (lbl === "5h" ? 0 : lbl === "周" ? 1 : 2);
      return rank(a.label) - rank(b.label);
    });

    if (id || buckets.length > 0) {
      groups.push({ id: id || description, description, buckets });
    }
  }
  return groups;
}

export function pickPrimaryGroup(
  groups: QuotaGroup[],
  quotaFamily: QuotaFamily,
  modelId: string,
): QuotaGroup | null {
  if (groups.length === 0) return null;
  const lowerModel = modelId.toLowerCase();

  const matchesKeyword = (group: QuotaGroup, kw: string) =>
    group.id.toLowerCase().includes(kw) || group.description.toLowerCase().includes(kw);

  if (quotaFamily === "gemini") {
    if (lowerModel.includes("hydrogen") || lowerModel.includes("flash")) {
      const flash = groups.find((g) => matchesKeyword(g, "flash") || matchesKeyword(g, "hydrogen"));
      if (flash) return flash;
    }
    const pro = groups.find(
      (g) =>
        matchesKeyword(g, "pro") ||
        matchesKeyword(g, "neon") ||
        matchesKeyword(g, "carbon") ||
        matchesKeyword(g, "helium") ||
        matchesKeyword(g, "gemini"),
    );
    if (pro) return pro;
  } else if (quotaFamily === "claude") {
    const claude = groups.find((g) => matchesKeyword(g, "claude"));
    if (claude) return claude;
  } else if (quotaFamily === "gpt") {
    const gpt = groups.find((g) => matchesKeyword(g, "gpt") || matchesKeyword(g, "openai"));
    if (gpt) return gpt;
  }

  return groups[0];
}

function buildCleanAgyEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NO_COLOR: "1",
    USAGE_MONITOR_CHILD_AGY: "1",
    USAGE_MONITOR_DISABLE_HUD: "1",
  };
  delete env.ANTIGRAVITY_LS_ADDRESS;
  delete env.ANTIGRAVITY_CSRF_TOKEN;
  delete env.ANTIGRAVITY_CONVERSATION_ID;
  delete env.ANTIGRAVITY_PROJECT_ID;
  return env;
}

function isAuthErrorText(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("not authenticated") ||
    lower.includes("please sign in") ||
    lower.includes("not logged in") ||
    lower.includes("login required") ||
    lower.includes("api key") ||
    lower.includes("unauthenticated")
  );
}

/**
 * Fetches official 5h/weekly model quotas via the local `agy usage --json` CLI,
 * with transient-error retry and disk cache preservation.
 */
export class AgyQuotaClient {
  private lastFetchedAt = 0;
  private readonly cachePath: string | null;
  private cached: Omit<QuotaSnapshot, "primaryGroup"> = {
    status: "not_installed",
    agyPath: null,
    fetchedAtMs: 0,
    groups: [],
  };
  private inFlight: Promise<void> | null = null;

  constructor(dataDir?: string) {
    this.cachePath = dataDir ? path.join(dataDir, "quota-cache.json") : null;
    this.loadDiskCache();
  }

  private loadDiskCache(): void {
    if (!this.cachePath) return;
    try {
      const raw = fs.readFileSync(this.cachePath, "utf8");
      const parsed = JSON.parse(raw) as Omit<QuotaSnapshot, "primaryGroup">;
      if (parsed && parsed.status === "connected" && Array.isArray(parsed.groups) && parsed.groups.length > 0) {
        this.cached = { ...parsed, stale: true };
      }
    } catch {
      // Ignore missing/invalid disk cache
    }
  }

  private saveDiskCache(snap: Omit<QuotaSnapshot, "primaryGroup">): void {
    if (!this.cachePath || snap.status !== "connected" || snap.groups.length === 0) return;
    try {
      fs.mkdirSync(path.dirname(this.cachePath), { recursive: true });
      const tmp = `${this.cachePath}.tmp-${process.pid}-${Date.now()}`;
      fs.writeFileSync(tmp, JSON.stringify({ ...snap, stale: false }, null, 2) + "\n", "utf8");
      fs.renameSync(tmp, this.cachePath);
    } catch {
      // Ignore disk cache write errors
    }
  }

  getCachedQuota(quotaFamily: QuotaFamily, modelId: string): QuotaSnapshot {
    return {
      ...this.cached,
      primaryGroup: pickPrimaryGroup(this.cached.groups, quotaFamily, modelId),
    };
  }

  async getQuota(
    quotaFamily: QuotaFamily,
    modelId: string,
    force = false,
  ): Promise<QuotaSnapshot> {
    const now = Date.now();
    if (force || now - this.lastFetchedAt >= QUOTA_CACHE_TTL_MS) {
      await this.refresh();
    }

    return this.getCachedQuota(quotaFamily, modelId);
  }

  private async refresh(): Promise<void> {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.doRefresh().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  private async execAgyOnce(agyPath: string): Promise<{ groups: QuotaGroup[]; errorMsg?: string }> {
    const { stdout } = await execFileAsync(agyPath, ["usage", "--json"], {
      timeout: EXEC_TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      env: buildCleanAgyEnv(),
    });
    const firstBrace = stdout.indexOf("{");
    const lastBrace = stdout.lastIndexOf("}");
    const jsonText =
      firstBrace !== -1 && lastBrace > firstBrace
        ? stdout.slice(firstBrace, lastBrace + 1)
        : stdout;
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const groups = parseQuotaGroups(parsed);
    if (groups.length > 0) {
      return { groups };
    }
    const errText = [
      typeof parsed.error === "string" ? parsed.error : "",
      typeof parsed.response === "string" ? parsed.response : "",
      typeof parsed.status === "string" ? parsed.status : "",
    ]
      .filter(Boolean)
      .join(" ");
    return { groups: [], errorMsg: errText || "未获取到配额分组" };
  }

  private async doRefresh(): Promise<void> {
    if (process.env.USAGE_MONITOR_CHILD_AGY === "1") {
      return;
    }
    const now = Date.now();
    const agyPath = locateAgyBinary();
    if (!agyPath) {
      this.cached = {
        status: "not_installed",
        agyPath: null,
        fetchedAtMs: now,
        error: "未检测到 agy CLI",
        groups: [],
      };
      this.lastFetchedAt = now;
      return;
    }

    let lastErrText = "";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await this.execAgyOnce(agyPath);
        if (res.groups.length > 0) {
          this.cached = {
            status: "connected",
            agyPath,
            fetchedAtMs: Date.now(),
            stale: false,
            groups: res.groups,
          };
          this.saveDiskCache(this.cached);
          this.lastFetchedAt = Date.now();
          return;
        }
        lastErrText = res.errorMsg || "未获取到配额分组";
        if (isAuthErrorText(lastErrText)) break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const stderrText =
          typeof (err as { stderr?: unknown })?.stderr === "string"
            ? ((err as { stderr: string }).stderr || "")
            : "";
        lastErrText = `${msg}\n${stderrText}`.trim();
        if (isAuthErrorText(lastErrText)) break;
      }

      if (attempt === 0) {
        await sleep(RETRY_DELAY_MS);
      }
    }

    const isAuthIssue = isAuthErrorText(lastErrText);
    if (!isAuthIssue && this.cached.groups.length > 0) {
      // Preserve last good quota on transient network errors (e.g. EOF / timeout)
      this.cached = {
        ...this.cached,
        agyPath,
        stale: true,
        error: "配额刷新暂时失败（显示缓存）",
      };
      this.lastFetchedAt = Date.now();
      return;
    }

    this.cached = {
      status: isAuthIssue ? "not_logged_in" : "error",
      agyPath,
      fetchedAtMs: Date.now(),
      error: isAuthIssue
        ? "尚未登录 Google 账号（请在终端运行 agy 登录）"
        : "配额网络请求失败（请稍后重试）",
      groups: [],
    };
    this.lastFetchedAt = Date.now();
  }
}
