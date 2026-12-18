import fs from "node:fs";
import path from "node:path";
import { DEFAULT_COMPACT_THRESHOLD } from "./model-limits.js";

export type StatsRange = "1d" | "7d" | "14d" | "30d";
export type PanelThemeMode = "light" | "dark" | "system" | "antigravity";

export interface RelativeOffset {
  x: number;
  y: number;
}

export interface HudDisplayConfig {
  showContext: boolean;
  showGeminiQuota: boolean;
  showClaudeQuota: boolean;
  show5hQuota: boolean;
  showWeeklyQuota: boolean;
  showResetTime: boolean;
  showTodayUsage: boolean;
  showTodayCache: boolean;
}

export const DEFAULT_HUD_DISPLAY: HudDisplayConfig = {
  showContext: true,
  showGeminiQuota: true,
  showClaudeQuota: true,
  show5hQuota: true,
  showWeeklyQuota: true,
  showResetTime: true,
  showTodayUsage: true,
  showTodayCache: true,
};

export interface HudLayoutState {
  hudOffsetFromBottomLeft: RelativeOffset;
  badgeOffsetFromBottomRight: RelativeOffset;
  showBadge: boolean;
  showHud: boolean;
  autoHideEnabled: boolean;
  autoHideDelaySec: number;
  hudWidth: number;
  panelBgOpacity: number;
  panelTheme: PanelThemeMode;
  hudDisplay: HudDisplayConfig;
  selectedRange: StatsRange;
  compactThresholdTokens: number;
  warnPercent: number;
  dangerPercent: number;
  lastTrackedConversationId: string | null;
}

const VALID_RANGES = new Set<StatsRange>(["1d", "7d", "14d", "30d"]);
const VALID_THEMES = new Set<PanelThemeMode>(["light", "dark", "system", "antigravity"]);

export const DEFAULT_HUD_STATE: HudLayoutState = {
  hudOffsetFromBottomLeft: { x: 12, y: 54 },
  badgeOffsetFromBottomRight: { x: 310, y: 26 },
  showBadge: true,
  showHud: true,
  autoHideEnabled: true,
  autoHideDelaySec: 3,
  hudWidth: 242,
  panelBgOpacity: 85,
  panelTheme: "antigravity",
  hudDisplay: { ...DEFAULT_HUD_DISPLAY },
  selectedRange: "1d",
  compactThresholdTokens: DEFAULT_COMPACT_THRESHOLD,
  warnPercent: 70,
  dangerPercent: 88,
  lastTrackedConversationId: null,
};

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

function sanitizeOffset(raw: unknown, fallback: RelativeOffset): RelativeOffset {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const obj = raw as Record<string, unknown>;
  return {
    x: clampNumber(obj.x, -4000, 4000, fallback.x),
    y: clampNumber(obj.y, -4000, 4000, fallback.y),
  };
}

function sanitizeHudDisplay(raw: unknown, base: HudDisplayConfig): HudDisplayConfig {
  if (!raw || typeof raw !== "object") return { ...base };
  const obj = raw as Record<string, unknown>;
  return {
    showContext: typeof obj.showContext === "boolean" ? obj.showContext : base.showContext,
    showGeminiQuota: typeof obj.showGeminiQuota === "boolean" ? obj.showGeminiQuota : base.showGeminiQuota,
    showClaudeQuota: typeof obj.showClaudeQuota === "boolean" ? obj.showClaudeQuota : base.showClaudeQuota,
    show5hQuota: typeof obj.show5hQuota === "boolean" ? obj.show5hQuota : base.show5hQuota,
    showWeeklyQuota: typeof obj.showWeeklyQuota === "boolean" ? obj.showWeeklyQuota : base.showWeeklyQuota,
    showResetTime: typeof obj.showResetTime === "boolean" ? obj.showResetTime : base.showResetTime,
    showTodayUsage: typeof obj.showTodayUsage === "boolean" ? obj.showTodayUsage : base.showTodayUsage,
    showTodayCache: typeof obj.showTodayCache === "boolean" ? obj.showTodayCache : base.showTodayCache,
  };
}

export function sanitizeHudState(
  patch: Partial<HudLayoutState> | undefined,
  base: HudLayoutState = DEFAULT_HUD_STATE,
): HudLayoutState {
  const input = patch || {};
  const warnPercent = clampNumber(input.warnPercent, 10, 95, base.warnPercent);
  const dangerPercent = clampNumber(
    input.dangerPercent,
    Math.min(99, warnPercent + 1),
    100,
    Math.max(warnPercent + 1, base.dangerPercent),
  );

  return {
    hudOffsetFromBottomLeft:
      input.hudOffsetFromBottomLeft !== undefined
        ? sanitizeOffset(input.hudOffsetFromBottomLeft, base.hudOffsetFromBottomLeft)
        : { ...base.hudOffsetFromBottomLeft },
    badgeOffsetFromBottomRight:
      input.badgeOffsetFromBottomRight !== undefined
        ? sanitizeOffset(input.badgeOffsetFromBottomRight, base.badgeOffsetFromBottomRight)
        : { ...base.badgeOffsetFromBottomRight },
    showBadge: typeof input.showBadge === "boolean" ? input.showBadge : base.showBadge,
    showHud: typeof input.showHud === "boolean" ? input.showHud : base.showHud,
    autoHideEnabled:
      typeof input.autoHideEnabled === "boolean" ? input.autoHideEnabled : base.autoHideEnabled,
    autoHideDelaySec: clampNumber(input.autoHideDelaySec, 1, 60, base.autoHideDelaySec),
    hudWidth: clampNumber(input.hudWidth, 196, 280, base.hudWidth),
    panelBgOpacity: clampNumber(input.panelBgOpacity, 50, 100, base.panelBgOpacity),
    panelTheme:
      typeof input.panelTheme === "string" && VALID_THEMES.has(input.panelTheme as PanelThemeMode)
        ? (input.panelTheme as PanelThemeMode)
        : base.panelTheme,
    hudDisplay: sanitizeHudDisplay(input.hudDisplay, base.hudDisplay),
    selectedRange:
      typeof input.selectedRange === "string" && VALID_RANGES.has(input.selectedRange as StatsRange)
        ? (input.selectedRange as StatsRange)
        : base.selectedRange,
    compactThresholdTokens: clampNumber(
      input.compactThresholdTokens,
      10_000,
      2_000_000,
      base.compactThresholdTokens,
    ),
    warnPercent,
    dangerPercent,
    lastTrackedConversationId:
      input.lastTrackedConversationId !== undefined
        ? typeof input.lastTrackedConversationId === "string" && input.lastTrackedConversationId.trim()
          ? input.lastTrackedConversationId.trim()
          : null
        : base.lastTrackedConversationId,
  };
}

/**
 * Atomically persists HUD layout offsets, display preferences, and last tracked conversation.
 */
export class StateStorage {
  private readonly statePath: string;

  constructor(private readonly dataDir: string) {
    this.statePath = path.join(this.dataDir, "state.json");
  }

  getState(): HudLayoutState {
    try {
      const raw = fs.readFileSync(this.statePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<HudLayoutState>;
      return sanitizeHudState(parsed, DEFAULT_HUD_STATE);
    } catch {
      return sanitizeHudState({}, DEFAULT_HUD_STATE);
    }
  }

  updateState(patch: Partial<HudLayoutState>): HudLayoutState {
    const current = this.getState();
    const next = sanitizeHudState(patch, current);
    fs.mkdirSync(this.dataDir, { recursive: true });
    const tmpPath = `${this.statePath}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2) + "\n", "utf8");
    fs.renameSync(tmpPath, this.statePath);
    return next;
  }

  resetLayout(): HudLayoutState {
    return this.updateState({
      hudOffsetFromBottomLeft: { ...DEFAULT_HUD_STATE.hudOffsetFromBottomLeft },
      badgeOffsetFromBottomRight: { ...DEFAULT_HUD_STATE.badgeOffsetFromBottomRight },
      showBadge: true,
      showHud: true,
      autoHideEnabled: true,
      autoHideDelaySec: 3,
      hudWidth: 242,
      panelBgOpacity: 85,
      panelTheme: "antigravity",
      hudDisplay: { ...DEFAULT_HUD_DISPLAY },
    });
  }
}
