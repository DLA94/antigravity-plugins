export const DEFAULT_COMPACT_THRESHOLD = 135_000;
export const FALLBACK_CONTEXT_LIMIT = 200_000;

export type QuotaFamily = "gemini" | "claude" | "gpt" | "other";

export interface ModelMeta {
  modelId: string;
  displayName: string;
  contextLimit: number;
  isEstimatedLimit: boolean;
  quotaFamily: QuotaFamily;
}

interface BuiltinModelRule {
  pattern: RegExp;
  baseName: string;
  contextLimit: number;
  quotaFamily: QuotaFamily;
}

const BUILTIN_MODEL_RULES: BuiltinModelRule[] = [
  { pattern: /^gemini-4-neon(?:-(.+))?$/i, baseName: "Gemini 4 Neon", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-4-carbon(?:-(.+))?$/i, baseName: "Gemini 4 Carbon", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-4-hydrogen(?:-(.+))?$/i, baseName: "Gemini 4 Hydrogen", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-(?:4-)?helium(?:-(.+))?$/i, baseName: "Gemini Helium", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-4-(.+)$/i, baseName: "Gemini 4", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-3(?:[.-](.+))?$/i, baseName: "Gemini 3", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-2\.5(?:[.-](.+))?$/i, baseName: "Gemini 2.5", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-2(?:[.-](.+))?$/i, baseName: "Gemini 2", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^gemini-(.+)$/i, baseName: "Gemini", contextLimit: 1_000_000, quotaFamily: "gemini" },
  { pattern: /^claude-((?:opus|sonnet)-(?:5|4-6)(?:[.-].+)?)$/i, baseName: "Claude", contextLimit: 1_000_000, quotaFamily: "claude" },
  { pattern: /^claude-(.+)$/i, baseName: "Claude", contextLimit: 200_000, quotaFamily: "claude" },
  { pattern: /^gpt-5(?:[.-](.+))?$/i, baseName: "GPT-5", contextLimit: 400_000, quotaFamily: "gpt" },
  { pattern: /^o[34](?:[.-](.+))?$/i, baseName: "OpenAI Reasoning", contextLimit: 200_000, quotaFamily: "gpt" },
  { pattern: /^gpt-4(?:[.-](.+))?$/i, baseName: "GPT-4", contextLimit: 128_000, quotaFamily: "gpt" },
];

function titleCaseToken(token: string): string {
  if (!token) return "";
  if (/^\d+(\.\d+)?$/.test(token)) return token;
  if (token.toLowerCase() === "xhigh") return "Extra";
  return token.charAt(0).toUpperCase() + token.slice(1);
}

function formatFallbackDisplayName(modelId: string): string {
  const cleaned = modelId.trim();
  if (!cleaned) return "Unknown Model";
  return cleaned
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCaseToken)
    .join(" ");
}

function formatRuleDisplayName(rule: BuiltinModelRule, match: RegExpMatchArray, modelId: string): string {
  const suffix = match[1]?.trim();
  if (!suffix) return rule.baseName;

  const formattedSuffix = suffix
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCaseToken)
    .join(" ");

  if (rule.baseName === "Claude" || rule.baseName === "Gemini 4" || rule.baseName === "Gemini") {
    return `${rule.baseName} ${formattedSuffix}`;
  }
  if (rule.baseName === "OpenAI Reasoning") {
    return formatFallbackDisplayName(modelId);
  }
  return `${rule.baseName} (${formattedSuffix})`;
}

const PAREN_EFFORT_RE =
  /\s*\((?:extra[-_\s]?high|xhigh|minimal|medium|med|high|low|extra|max|tiered|adaptive|thinking)\)\s*$/i;
const EFFORT_SUFFIX_RE =
  /(?:[-_:\s]+(?:effort|reasoning|thinking))?[-_:\s]+(?:extra[-_\s]?high|xhigh|minimal|medium|med|high|low|extra|tiered|adaptive|thinking)$/i;
const MAX_EFFORT_SUFFIX_RE = /^((?:gemini|claude|gpt|o[34])[-_].+?)[-_:\s]+max$/i;

/**
 * Strips thinking-effort suffixes so usage stats aggregate by base model.
 */
export function normalizeStatsModelId(rawModelId: string | undefined): string {
  const cleaned = (rawModelId || "unknown").trim().toLowerCase();
  if (!cleaned) return "unknown";

  let normalized = cleaned;
  for (let i = 0; i < 6; i += 1) {
    const prev = normalized;
    const withoutParen = normalized.replace(PAREN_EFFORT_RE, "").trim();
    if (withoutParen) {
      normalized = withoutParen;
    }
    const withoutEffort = normalized.replace(EFFORT_SUFFIX_RE, "").trim();
    if (withoutEffort) {
      normalized = withoutEffort;
    }
    const maxMatch = normalized.match(MAX_EFFORT_SUFFIX_RE);
    if (maxMatch?.[1]) {
      normalized = maxMatch[1].trim();
    }
    if (normalized === prev) break;
  }
  return normalized || cleaned;
}

/**
 * Resolves a model's human-readable name, context window limit, and quota family.
 */
export function resolveModelMeta(
  rawModelId: string | undefined,
  overrides: Record<string, number> = {},
): ModelMeta {
  const modelId = (rawModelId || "unknown").trim() || "unknown";
  const lowerId = modelId.toLowerCase();

  let displayName = formatFallbackDisplayName(modelId);
  let contextLimit = FALLBACK_CONTEXT_LIMIT;
  let isEstimatedLimit = true;
  let quotaFamily: QuotaFamily = "other";

  for (const rule of BUILTIN_MODEL_RULES) {
    const match = modelId.match(rule.pattern);
    if (match) {
      displayName = formatRuleDisplayName(rule, match, modelId);
      contextLimit = rule.contextLimit;
      isEstimatedLimit = false;
      quotaFamily = rule.quotaFamily;
      break;
    }
  }

  const exactOverride = overrides[modelId] ?? overrides[lowerId];
  if (typeof exactOverride === "number" && Number.isFinite(exactOverride) && exactOverride >= 1_000) {
    contextLimit = Math.round(exactOverride);
    isEstimatedLimit = false;
  }

  return {
    modelId,
    displayName,
    contextLimit,
    isEstimatedLimit,
    quotaFamily,
  };
}
