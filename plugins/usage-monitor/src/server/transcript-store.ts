import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { QuotaSnapshot } from "./agy-quota.js";
import type { LsConversationMeta } from "./ls-client.js";
import { normalizeStatsModelId, resolveModelMeta, type QuotaFamily } from "./model-limits.js";
import type { HudLayoutState, StatsRange } from "./storage.js";

export type ContextHealth = "healthy" | "compact_soon" | "warn" | "danger";

interface PlannerStepRecord {
  stepIndex: number;
  createdAtMs: number;
  model: string;
  inputTokens: number;
  uncachedInputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  toolNames: string[];
  compacted: boolean;
}

interface ParsedSession {
  id: string;
  filePath: string;
  title: string;
  createdAtMs: number;
  updatedAtMs: number;
  userTurns: number;
  plannerCalls: number;
  totalInputTokens: number;
  totalUncachedInputTokens: number;
  totalCacheReadTokens: number;
  totalOutputTokens: number;
  currentContextTokens: number;
  peakContextTokens: number;
  compactionCount: number;
  lastModel: string;
  lastStepType: string;
  lastStepStatus: string;
  lastStepHadTools: boolean;
  lastStepAtMs: number;
  toolCalls: number;
  toolErrors: number;
  steps: PlannerStepRecord[];
}

interface FileCacheEntry {
  dev: number;
  ino: number;
  size: number;
  mtimeMs: number;
  parsedOffset: number;
  carryBuffer: Buffer;
  justAppended: boolean;
  session: ParsedSession;
}

export interface TrackedSessionView {
  id: string;
  title: string;
  runState: "running" | "idle";
  modelId: string;
  modelDisplayName: string;
  quotaFamily: QuotaFamily;
  currentContextTokens: number;
  contextLimit: number;
  isEstimatedLimit: boolean;
  contextPct: number;
  compactThresholdTokens: number;
  compactPct: number;
  contextHealth: ContextHealth;
  peakContextTokens: number;
  compactionCount: number;
  cacheHitRate: number;
  plannerCalls: number;
  updatedAtMs: number;
}

export interface PeriodSummary {
  totalTokens: number;
  inputTokens: number;
  uncachedInputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  cacheHitRate: number;
  plannerCalls: number;
  userTurns: number;
  toolCalls: number;
  toolErrors: number;
  activeSessions: number;
}

export interface ModelBucketUsage {
  uncachedInputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  totalTokens: number;
  calls: number;
}

export interface TrendBucket {
  key: string;
  label: string;
  uncachedInputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  totalTokens: number;
  calls: number;
  byModel: Record<string, ModelBucketUsage>;
}

export interface ModelRow {
  modelId: string;
  displayName: string;
  calls: number;
  totalTokens: number;
  cacheHitRate: number;
  sharePct: number;
}

export interface HudPayload {
  fingerprint: string;
  generatedAt: number;
  trackedSession: TrackedSessionView | null;
  todaySummary: PeriodSummary;
  rangeStats: {
    range: StatsRange;
    summary: PeriodSummary;
    trend: TrendBucket[];
    models: ModelRow[];
  };
  quota: QuotaSnapshot;
  layout: HudLayoutState;
}

const MAX_STORED_STEPS = 500;
const RUNNING_RECENCY_MS = 90_000;
const MAX_BRAIN_ENTRIES = 1_000;

function createEmptySession(id: string, filePath: string): ParsedSession {
  return {
    id,
    filePath,
    title: id.slice(0, 8),
    createdAtMs: 0,
    updatedAtMs: 0,
    userTurns: 0,
    plannerCalls: 0,
    totalInputTokens: 0,
    totalUncachedInputTokens: 0,
    totalCacheReadTokens: 0,
    totalOutputTokens: 0,
    currentContextTokens: 0,
    peakContextTokens: 0,
    compactionCount: 0,
    lastModel: "",
    lastStepType: "",
    lastStepStatus: "",
    lastStepHadTools: false,
    lastStepAtMs: 0,
    toolCalls: 0,
    toolErrors: 0,
    steps: [],
  };
}

function cleanUserPromptTitle(rawContent: string): string {
  let text = rawContent;
  const reqMatch = text.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i);
  if (reqMatch?.[1]) {
    text = reqMatch[1];
  } else {
    text = text.replace(/<ADDITIONAL_METADATA>[\s\S]*$/i, "");
    text = text.replace(/<\/?USER_REQUEST>/gi, "");
  }
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  return normalized.length > 64 ? `${normalized.slice(0, 63)}…` : normalized;
}

function parseTimestampMs(raw: unknown): number {
  if (typeof raw !== "string" || !raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

function extractToolNames(rawCalls: unknown): string[] {
  if (!Array.isArray(rawCalls)) return [];
  const names: string[] = [];
  for (const call of rawCalls) {
    if (!call || typeof call !== "object") continue;
    const obj = call as Record<string, unknown>;
    const fn = obj.function as Record<string, unknown> | undefined;
    const name =
      (typeof obj.name === "string" && obj.name.trim()) ||
      (typeof obj.toolName === "string" && obj.toolName.trim()) ||
      (typeof fn?.name === "string" && fn.name.trim()) ||
      "";
    if (name) names.push(name);
  }
  return names;
}

function resolveBrainDirs(): string[] {
  const custom = process.env.USAGE_MONITOR_BRAIN_DIRS?.trim();
  if (custom) {
    return custom
      .split(path.delimiter)
      .map((item) => {
        const eqIdx = item.indexOf("=");
        const rawPath = eqIdx > 0 ? item.slice(eqIdx + 1) : item;
        return path.resolve(rawPath.trim());
      })
      .filter((dir) => dir && fs.existsSync(dir));
  }

  const home = os.homedir();
  return [
    path.join(home, ".gemini", "antigravity", "brain"),
    path.join(home, ".gemini", "antigravity-cli", "brain"),
    path.join(home, ".gemini", "antigravity-ide", "brain"),
  ].filter((dir) => fs.existsSync(dir));
}

function discoverTranscripts(brainDir: string): Array<{ id: string; filePath: string }> {
  const results: Array<{ id: string; filePath: string }> = [];
  let rootReal = "";
  try {
    rootReal = fs.realpathSync(brainDir);
  } catch {
    return results;
  }

  const tryCollect = (convDir: string, id: string) => {
    const transcriptPath = path.join(convDir, ".system_generated", "logs", "transcript.jsonl");
    try {
      const stat = fs.statSync(transcriptPath);
      if (!stat.isFile()) return;
      const real = fs.realpathSync(transcriptPath);
      if (!real.startsWith(rootReal + path.sep)) return;
      results.push({ id, filePath: transcriptPath });
    } catch {
      // Ignore missing transcript
    }
  };

  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(brainDir, { withFileTypes: true });
  } catch {
    return results;
  }

  let scanned = 0;
  for (const entry of entries) {
    if (scanned >= MAX_BRAIN_ENTRIES) break;
    if (!entry.isDirectory()) continue;
    scanned += 1;

    if (entry.name === "v1") {
      const v1Dir = path.join(brainDir, "v1");
      try {
        for (const realm of fs.readdirSync(v1Dir, { withFileTypes: true })) {
          if (!realm.isDirectory()) continue;
          const realmDir = path.join(v1Dir, realm.name);
          for (const actor of fs.readdirSync(realmDir, { withFileTypes: true })) {
            if (!actor.isDirectory()) continue;
            const actorDir = path.join(realmDir, actor.name);
            for (const leaf of fs.readdirSync(actorDir, { withFileTypes: true })) {
              if (!leaf.isDirectory()) continue;
              tryCollect(path.join(actorDir, leaf.name), `v1/${realm.name}/${actor.name}/${leaf.name}`);
            }
          }
        }
      } catch {
        // Ignore incomplete v1 dirs
      }
      continue;
    }

    tryCollect(path.join(brainDir, entry.name), entry.name);
  }

  return results;
}

function formatDayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDayLabel(ms: number): string {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function computeContextHealth(
  currentTokens: number,
  contextLimit: number,
  layout: HudLayoutState,
): { contextPct: number; compactPct: number; health: ContextHealth } {
  const safeLimit = Math.max(1, contextLimit);
  const contextPct = Number(((currentTokens / safeLimit) * 100).toFixed(1));
  const compactThreshold = Math.max(1, layout.compactThresholdTokens);
  const compactPct = Number(((currentTokens / compactThreshold) * 100).toFixed(1));

  if (contextPct >= layout.dangerPercent) return { contextPct, compactPct, health: "danger" };
  if (contextPct >= layout.warnPercent) return { contextPct, compactPct, health: "warn" };
  if (currentTokens >= compactThreshold * 0.85) return { contextPct, compactPct, health: "compact_soon" };
  return { contextPct, compactPct, health: "healthy" };
}

/**
 * Incrementally parses local transcript.jsonl files and strictly tracks
 * currently running conversations (holding the previous one when all are idle).
 */
export class TranscriptStore {
  private readonly cache = new Map<string, FileCacheEntry>();

  private syncAllFiles(): void {
    const brainDirs = resolveBrainDirs();
    const discoveredPaths = new Set<string>();

    for (const brainDir of brainDirs) {
      for (const item of discoverTranscripts(brainDir)) {
        discoveredPaths.add(item.filePath);
        this.syncSingleFile(item.id, item.filePath);
      }
    }

    for (const cachedPath of this.cache.keys()) {
      if (!discoveredPaths.has(cachedPath)) {
        this.cache.delete(cachedPath);
      }
    }
  }

  private syncSingleFile(id: string, filePath: string): void {
    let stat: fs.Stats;
    try {
      stat = fs.statSync(filePath);
      if (!stat.isFile()) return;
    } catch {
      this.cache.delete(filePath);
      return;
    }

    let entry = this.cache.get(filePath);
    if (
      entry &&
      entry.ino === stat.ino &&
      entry.dev === stat.dev &&
      entry.size === stat.size &&
      entry.mtimeMs === stat.mtimeMs
    ) {
      entry.justAppended = false;
      return;
    }

    const hadPriorState = Boolean(entry && entry.parsedOffset > 0);
    if (!entry || entry.ino !== stat.ino || entry.dev !== stat.dev || stat.size < entry.parsedOffset) {
      entry = {
        dev: stat.dev,
        ino: stat.ino,
        size: 0,
        mtimeMs: 0,
        parsedOffset: 0,
        carryBuffer: Buffer.alloc(0),
        justAppended: false,
        session: createEmptySession(id, filePath),
      };
      this.cache.set(filePath, entry);
    }

    const bytesToRead = stat.size - entry.parsedOffset;
    let appendedNewLines = false;

    if (bytesToRead > 0) {
      const chunk = Buffer.allocUnsafe(bytesToRead);
      const fd = fs.openSync(filePath, "r");
      try {
        let totalRead = 0;
        while (totalRead < bytesToRead) {
          const n = fs.readSync(fd, chunk, totalRead, bytesToRead - totalRead, entry.parsedOffset + totalRead);
          if (n <= 0) break;
          totalRead += n;
        }

        const combined =
          entry.carryBuffer.length > 0
            ? Buffer.concat([entry.carryBuffer, chunk.subarray(0, totalRead)])
            : chunk.subarray(0, totalRead);

        let lineStart = 0;
        for (let i = 0; i < combined.length; i += 1) {
          if (combined[i] === 0x0a) {
            const line = combined.subarray(lineStart, i).toString("utf8").trim();
            if (line) {
              this.applyTranscriptLine(entry.session, line);
              appendedNewLines = true;
            }
            lineStart = i + 1;
          }
        }

        entry.carryBuffer =
          lineStart < combined.length ? Buffer.from(combined.subarray(lineStart)) : Buffer.alloc(0);
        entry.parsedOffset += totalRead;
      } finally {
        fs.closeSync(fd);
      }
    }

    entry.justAppended = hadPriorState && appendedNewLines;
    entry.size = stat.size;
    entry.mtimeMs = stat.mtimeMs;
    if (entry.session.updatedAtMs === 0) entry.session.updatedAtMs = stat.mtimeMs;
    if (entry.session.createdAtMs === 0) entry.session.createdAtMs = stat.birthtimeMs || stat.mtimeMs;
  }

  private applyTranscriptLine(session: ParsedSession, line: string): void {
    let record: Record<string, unknown>;
    try {
      record = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = typeof record.type === "string" ? record.type : "";
    const status = typeof record.status === "string" ? record.status : "";
    const createdAtMs = parseTimestampMs(record.created_at);
    const stepIndex = typeof record.step_index === "number" ? record.step_index : session.steps.length;

    if (createdAtMs > 0) {
      if (session.createdAtMs === 0 || createdAtMs < session.createdAtMs) session.createdAtMs = createdAtMs;
      if (createdAtMs > session.updatedAtMs) session.updatedAtMs = createdAtMs;
    }

    session.lastStepType = type;
    session.lastStepStatus = status;
    session.lastStepAtMs = createdAtMs || session.updatedAtMs;
    session.lastStepHadTools = false;

    if (type === "USER_INPUT") {
      session.userTurns += 1;
      if (typeof record.content === "string" && session.title === session.id.slice(0, 8)) {
        const cleaned = cleanUserPromptTitle(record.content);
        if (cleaned) session.title = cleaned;
      }
      return;
    }

    if (type === "PLANNER_RESPONSE") {
      const model = typeof record.model === "string" && record.model.trim() ? record.model.trim() : "unknown";
      const uncachedInputTokens = Math.max(0, Number(record.input_tokens) || 0);
      const cacheReadTokens = Math.max(0, Number(record.cache_read_tokens) || 0);
      const inputTokens = uncachedInputTokens + cacheReadTokens;
      const outputTokens = Math.max(0, Number(record.output_tokens) || 0);
      const toolNames = extractToolNames(record.tool_calls);

      let compacted = false;
      if (
        session.currentContextTokens >= 25_000 &&
        inputTokens > 0 &&
        session.currentContextTokens - inputTokens >= 10_000 &&
        inputTokens <= session.currentContextTokens * 0.7
      ) {
        compacted = true;
        session.compactionCount += 1;
      }

      session.plannerCalls += 1;
      session.totalInputTokens += inputTokens;
      session.totalUncachedInputTokens += uncachedInputTokens;
      session.totalCacheReadTokens += cacheReadTokens;
      session.totalOutputTokens += outputTokens;

      if (inputTokens > 0) {
        session.currentContextTokens = inputTokens;
        if (inputTokens > session.peakContextTokens) session.peakContextTokens = inputTokens;
      }
      if (model !== "unknown") session.lastModel = model;

      if (toolNames.length > 0) {
        session.lastStepHadTools = true;
        session.toolCalls += toolNames.length;
      }
      if (status === "ERROR") session.toolErrors += 1;

      session.steps.push({
        stepIndex,
        createdAtMs: createdAtMs || session.updatedAtMs || Date.now(),
        model,
        inputTokens,
        uncachedInputTokens,
        cacheReadTokens,
        outputTokens,
        toolNames,
        compacted,
      });

      if (session.steps.length > MAX_STORED_STEPS) {
        session.steps.splice(0, session.steps.length - MAX_STORED_STEPS);
      }
      return;
    }

    if (status === "ERROR" || (typeof record.exit_code === "number" && record.exit_code !== 0)) {
      session.toolErrors += 1;
    }
  }

  private resolveRunState(
    entry: FileCacheEntry,
    lsMeta: Map<string, LsConversationMeta>,
    nowMs: number,
  ): "running" | "idle" {
    const ls = lsMeta.get(entry.session.id);
    if (ls?.runState) return ls.runState;
    if (entry.justAppended && nowMs - entry.session.lastStepAtMs <= RUNNING_RECENCY_MS) {
      return "running";
    }
    const s = entry.session;
    if (s.lastStepStatus === "RUNNING") return "running";
    if (
      nowMs - s.lastStepAtMs <= RUNNING_RECENCY_MS &&
      (s.lastStepType === "USER_INPUT" || (s.lastStepType === "PLANNER_RESPONSE" && s.lastStepHadTools))
    ) {
      return "running";
    }
    return "idle";
  }

  private aggregatePeriod(
    entries: FileCacheEntry[],
    range: StatsRange,
    nowMs: number,
  ): { summary: PeriodSummary; trend: TrendBucket[]; models: ModelRow[] } {
    const days = range === "7d" ? 7 : range === "14d" ? 14 : 30;
    const cutoffMs =
      range === "1d"
        ? new Date(new Date(nowMs).setHours(0, 0, 0, 0)).getTime()
        : (() => {
            const d = new Date(nowMs);
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() - (days - 1));
            return d.getTime();
          })();

    const trendMap = new Map<string, TrendBucket>();
    if (range === "1d") {
      for (let h = 0; h < 24; h += 1) {
        const key = String(h).padStart(2, "0");
        trendMap.set(key, {
          key,
          label: `${key}:00`,
          uncachedInputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          calls: 0,
          byModel: {},
        });
      }
    } else {
      const base = new Date(nowMs);
      base.setHours(0, 0, 0, 0);
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date(base);
        d.setDate(base.getDate() - i);
        const ms = d.getTime();
        trendMap.set(formatDayKey(ms), {
          key: formatDayKey(ms),
          label: formatDayLabel(ms),
          uncachedInputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          calls: 0,
          byModel: {},
        });
      }
    }

    let inputTokens = 0;
    let uncachedInputTokens = 0;
    let cacheReadTokens = 0;
    let outputTokens = 0;
    let plannerCalls = 0;
    let userTurns = 0;
    let toolCalls = 0;
    let toolErrors = 0;
    let activeSessions = 0;

    const modelMap = new Map<string, { calls: number; input: number; cacheRead: number; output: number }>();

    for (const entry of entries) {
      const s = entry.session;
      if (s.updatedAtMs >= cutoffMs) {
        activeSessions += 1;
        userTurns += s.userTurns;
        toolErrors += s.toolErrors;
      }

      for (const step of s.steps) {
        if (step.createdAtMs < cutoffMs) continue;
        plannerCalls += 1;
        inputTokens += step.inputTokens;
        uncachedInputTokens += step.uncachedInputTokens;
        cacheReadTokens += step.cacheReadTokens;
        outputTokens += step.outputTokens;
        toolCalls += step.toolNames.length;

        const statsModelId = normalizeStatsModelId(step.model);
        const m = modelMap.get(statsModelId) || { calls: 0, input: 0, cacheRead: 0, output: 0 };
        m.calls += 1;
        m.input += step.inputTokens;
        m.cacheRead += step.cacheReadTokens;
        m.output += step.outputTokens;
        modelMap.set(statsModelId, m);

        const bucketKey =
          range === "1d"
            ? String(new Date(step.createdAtMs).getHours()).padStart(2, "0")
            : formatDayKey(step.createdAtMs);
        const bucket = trendMap.get(bucketKey);
        if (bucket) {
          bucket.uncachedInputTokens += step.uncachedInputTokens;
          bucket.cacheReadTokens += step.cacheReadTokens;
          bucket.outputTokens += step.outputTokens;
          bucket.totalTokens += step.inputTokens + step.outputTokens;
          bucket.calls += 1;
          const mb = bucket.byModel[statsModelId] || {
            uncachedInputTokens: 0,
            cacheReadTokens: 0,
            outputTokens: 0,
            totalTokens: 0,
            calls: 0,
          };
          mb.uncachedInputTokens += step.uncachedInputTokens;
          mb.cacheReadTokens += step.cacheReadTokens;
          mb.outputTokens += step.outputTokens;
          mb.totalTokens += step.inputTokens + step.outputTokens;
          mb.calls += 1;
          bucket.byModel[statsModelId] = mb;
        }
      }
    }

    const totalTokens = inputTokens + outputTokens;
    const cacheHitRate = inputTokens > 0 ? Number(((cacheReadTokens / inputTokens) * 100).toFixed(1)) : 0;

    const models: ModelRow[] = Array.from(modelMap.entries())
      .map(([modelId, m]) => {
        const meta = resolveModelMeta(modelId);
        const modelTotal = m.input + m.output;
        return {
          modelId,
          displayName: meta.displayName,
          calls: m.calls,
          totalTokens: modelTotal,
          cacheHitRate: m.input > 0 ? Number(((m.cacheRead / m.input) * 100).toFixed(1)) : 0,
          sharePct: totalTokens > 0 ? Number(((modelTotal / totalTokens) * 100).toFixed(1)) : 0,
        };
      })
      .sort((a, b) => b.totalTokens - a.totalTokens);

    return {
      summary: {
        totalTokens,
        inputTokens,
        uncachedInputTokens,
        cacheReadTokens,
        outputTokens,
        cacheHitRate,
        plannerCalls,
        userTurns,
        toolCalls,
        toolErrors,
        activeSessions,
      },
      trend: Array.from(trendMap.values()),
      models,
    };
  }

  /**
   * Builds the current snapshot and returns which conversation ID should be remembered.
   */
  buildSnapshot(options: {
    layout: HudLayoutState;
    lsMeta: Map<string, LsConversationMeta>;
    nowMs?: number;
  }): {
    trackedConversationId: string | null;
    trackedModelFamily: QuotaFamily;
    trackedModelId: string;
    trackedSession: TrackedSessionView | null;
    todaySummary: PeriodSummary;
    rangeStats: { range: StatsRange; summary: PeriodSummary; trend: TrendBucket[]; models: ModelRow[] };
    dataHash: string;
  } {
    this.syncAllFiles();
    const nowMs = options.nowMs ?? Date.now();

    const entries = Array.from(this.cache.values())
      .filter((e) => e.session.plannerCalls > 0 || e.session.userTurns > 0)
      .sort((a, b) => b.session.updatedAtMs - a.session.updatedAtMs);

    const runningEntries = entries.filter(
      (e) => this.resolveRunState(e, options.lsMeta, nowMs) === "running",
    );

    let chosen: FileCacheEntry | undefined;
    if (runningEntries.length > 0) {
      chosen = runningEntries[0];
    } else if (options.layout.lastTrackedConversationId) {
      chosen = entries.find((e) => e.session.id === options.layout.lastTrackedConversationId);
    }
    if (!chosen && entries.length > 0) {
      chosen = entries[0];
    }

    let trackedSession: TrackedSessionView | null = null;
    let trackedModelFamily: QuotaFamily = "gemini";
    let trackedModelId = "unknown";

    if (chosen) {
      const s = chosen.session;
      const ls = options.lsMeta.get(s.id);
      const runState = this.resolveRunState(chosen, options.lsMeta, nowMs);
      const meta = resolveModelMeta(s.lastModel);
      const { contextPct, compactPct, health } = computeContextHealth(
        s.currentContextTokens,
        meta.contextLimit,
        options.layout,
      );
      const cacheHitRate =
        s.totalInputTokens > 0
          ? Number(((s.totalCacheReadTokens / s.totalInputTokens) * 100).toFixed(1))
          : 0;

      trackedModelFamily = meta.quotaFamily;
      trackedModelId = meta.modelId;
      trackedSession = {
        id: s.id,
        title: ls?.title || s.title || s.id.slice(0, 8),
        runState,
        modelId: meta.modelId,
        modelDisplayName: meta.displayName,
        quotaFamily: meta.quotaFamily,
        currentContextTokens: s.currentContextTokens,
        contextLimit: meta.contextLimit,
        isEstimatedLimit: meta.isEstimatedLimit,
        contextPct,
        compactThresholdTokens: options.layout.compactThresholdTokens,
        compactPct,
        contextHealth: health,
        peakContextTokens: s.peakContextTokens,
        compactionCount: s.compactionCount,
        cacheHitRate,
        plannerCalls: s.plannerCalls,
        updatedAtMs: Math.max(s.updatedAtMs, ls?.updateTimeMs || 0),
      };
    }

    const todayAgg = this.aggregatePeriod(entries, "1d", nowMs);
    const rangeAgg =
      options.layout.selectedRange === "1d"
        ? todayAgg
        : this.aggregatePeriod(entries, options.layout.selectedRange, nowMs);

    const hash = crypto.createHash("sha256");
    hash.update(JSON.stringify(options.layout));
    hash.update(`|${trackedSession?.id || ""}:${trackedSession?.runState || ""}`);
    for (const e of entries.slice(0, 50)) {
      hash.update(`|${e.session.id}:${e.parsedOffset}:${e.mtimeMs}`);
    }

    return {
      trackedConversationId: trackedSession?.id || null,
      trackedModelFamily,
      trackedModelId,
      trackedSession,
      todaySummary: todayAgg.summary,
      rangeStats: {
        range: options.layout.selectedRange,
        ...rangeAgg,
      },
      dataHash: hash.digest("hex").slice(0, 20),
    };
  }
}
