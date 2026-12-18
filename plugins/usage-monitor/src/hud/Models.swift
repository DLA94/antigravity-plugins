import Foundation

struct RelativeOffset: Codable, Equatable {
    var x: Double
    var y: Double
}

struct HudDisplayConfig: Codable, Equatable {
    var showContext: Bool
    var showGeminiQuota: Bool
    var showClaudeQuota: Bool
    var show5hQuota: Bool
    var showWeeklyQuota: Bool
    var showResetTime: Bool
    var showTodayUsage: Bool
    var showTodayCache: Bool

    static let defaults = HudDisplayConfig(
        showContext: true,
        showGeminiQuota: true,
        showClaudeQuota: true,
        show5hQuota: true,
        showWeeklyQuota: true,
        showResetTime: true,
        showTodayUsage: true,
        showTodayCache: true
    )

    func toDictionary() -> [String: Any] {
        return [
            "showContext": showContext,
            "showGeminiQuota": showGeminiQuota,
            "showClaudeQuota": showClaudeQuota,
            "show5hQuota": show5hQuota,
            "showWeeklyQuota": showWeeklyQuota,
            "showResetTime": showResetTime,
            "showTodayUsage": showTodayUsage,
            "showTodayCache": showTodayCache,
        ]
    }
}

struct HudLayoutState: Codable {
    var hudOffsetFromBottomLeft: RelativeOffset
    var badgeOffsetFromBottomRight: RelativeOffset
    var showBadge: Bool
    var showHud: Bool
    var autoHideEnabled: Bool?
    var autoHideDelaySec: Int?
    var hudWidth: Int?
    var panelBgOpacity: Int?
    var panelTheme: String?
    var hudDisplay: HudDisplayConfig?
    var selectedRange: String
    var compactThresholdTokens: Int
    var warnPercent: Int
    var dangerPercent: Int
    var lastTrackedConversationId: String?
}

struct TrackedSessionView: Codable {
    let id: String
    let title: String
    let runState: String
    let modelId: String
    let modelDisplayName: String
    let quotaFamily: String
    let currentContextTokens: Int
    let contextLimit: Int
    let isEstimatedLimit: Bool
    let contextPct: Double
    let compactThresholdTokens: Int
    let compactPct: Double
    let contextHealth: String
    let peakContextTokens: Int
    let compactionCount: Int
    let cacheHitRate: Double
    let plannerCalls: Int
    let updatedAtMs: Double
}

struct PeriodSummary: Codable {
    let totalTokens: Int
    let inputTokens: Int
    let uncachedInputTokens: Int
    let cacheReadTokens: Int
    let outputTokens: Int
    let cacheHitRate: Double
    let plannerCalls: Int
    let userTurns: Int
    let toolCalls: Int
    let toolErrors: Int
    let activeSessions: Int
}

struct ModelBucketUsage: Codable {
    let uncachedInputTokens: Int?
    let cacheReadTokens: Int?
    let outputTokens: Int?
    let totalTokens: Int
    let calls: Int
}

struct TrendBucket: Codable {
    let key: String
    let label: String
    let uncachedInputTokens: Int
    let cacheReadTokens: Int
    let outputTokens: Int
    let totalTokens: Int
    let calls: Int
    let byModel: [String: ModelBucketUsage]?
}

struct ModelRow: Codable {
    let modelId: String
    let displayName: String
    let calls: Int
    let totalTokens: Int
    let cacheHitRate: Double
    let sharePct: Double
}

struct RangeStats: Codable {
    let range: String
    let summary: PeriodSummary
    let trend: [TrendBucket]
    let models: [ModelRow]
}

struct QuotaBucket: Codable {
    let id: String
    let label: String
    let remainingPct: Double
    let resetTimeIso: String?
    let disabled: Bool?
}

struct QuotaGroup: Codable {
    let id: String
    let description: String
    let buckets: [QuotaBucket]
}

struct QuotaSnapshot: Codable {
    let status: String
    let agyPath: String?
    let fetchedAtMs: Double
    let error: String?
    let groups: [QuotaGroup]
    let primaryGroup: QuotaGroup?
}

struct HudPayload: Codable {
    let fingerprint: String
    let generatedAt: Double
    let trackedSession: TrackedSessionView?
    let todaySummary: PeriodSummary
    let rangeStats: RangeStats
    let quota: QuotaSnapshot
    let layout: HudLayoutState
}

struct InboundEnvelope: Codable {
    let type: String
    let payload: HudPayload?
    let action: String?
}

enum OutboundBridge {
    private static let lock = NSLock()

    static func send(_ dict: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: dict, options: []),
              var text = String(data: data, encoding: .utf8) else {
            return
        }
        text.append("\n")
        lock.lock()
        defer { lock.unlock() }
        if let outData = text.data(using: .utf8) {
            FileHandle.standardOutput.write(outData)
            fflush(stdout)
        }
    }
}
