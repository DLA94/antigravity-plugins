# Changelog

[简体中文](./CHANGELOG.md) | English | [← Back to Plugin Docs](./README.en.md)

All notable changes to **usage-monitor** are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this plugin follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## 📋 Release Summary

| Tag | Date | Summary |
| :--- | :--- | :--- |
| `[v1.1.2]` | `2026-12-19` | Fix Usage range switcher latency and stale-snapshot race, cache theme polling |
| `[v1.1.1]` | `2026-12-19` | Fix Gemini Helium context limit & quota group detection, add generic Gemini fallback rule |
| `[v1.1.0]` | `2026-12-18` | Official solid themes, 50%–100% unified opacity, 14d range, per-model timeline & hover cross-filtering, base-model aggregation |
| `[v1.0.0]` | `2026-12-17` | Initial release: macOS native floating HUD, popup settings panel, and adjacent stats dashboard |

---

## [v1.1.2] - 2026-12-19

### 🐛 Fixed
- **Fix Usage range switcher latency and snap-back race**: Added `getCachedMetadataMap()` in `ls-client.ts` so `set_range` / `save_layout` / `reset_layout` bypass LS network calls and `agy` quota refreshes for instant response; added monotonic sequence guards (`snapshotSeq` / `lastSentSeq`) and post-await `selectedRange` re-reads in `hud-bridge.ts` to prevent stale polling snapshots from overwriting newly selected ranges.
- **Client-side range guard and hit-target fix**: Added a 2-second `pendingRange` guard in `StatsDrawerPanel.swift` to drop stale in-flight snapshots and set `.fillEqually` on the range segmented control.

### ✨ Changed
- **Skip redundant theme polling redraws**: Cached `lastAppliedAppearanceKey` in `main.swift` so periodic polling only reapplies appearance when the resolved theme actually changes.

---

## [v1.1.1] - 2026-12-19

### 🐛 Fixed
- **Fix Gemini Helium context limit detection**: Added `/^gemini-(?:4-)?helium(?:-(.+))?$/i` rule so unversioned model ID `gemini-helium-high` no longer falls back to a `200K` limit, `quotaFamily: "other"`, or unparenthesized name `Gemini Helium High`; it now resolves to `Gemini Helium (High)`, `1.00M` context limit, and the `gemini` quota family.
- **Add Helium quota group keyword**: Included `helium` in `pickPrimaryGroup` Gemini matching inside `agy-quota.ts`.

### ✨ Changed
- **Add generic Gemini fallback rule**: Added `/^gemini-(.+)$/i` (`1.00M` / `gemini` quota family) after all built-in Gemini rules with clean space-joined display formatting so future unversioned `gemini-<codename>-*` models avoid falling back to `200K`.

### ✅ Tests
- Added isolated `runHeliumSuite` in `scripts/test-mcp.mjs` covering `gemini-helium-high` active tracking, `gemini-helium-high`/`medium` stats merging, and generic fallback for `gemini-argon-high`.

---

## [v1.1.0] - 2026-12-18

### ✨ Added & Changed
- **Official Solid Themes & Antigravity Sync**: Replaced frosted glass with flat sRGB palettes matching Antigravity (`#070708` Dark, `#FFFFFF` Light); added `panelTheme` setting with `antigravity` (default, auto-syncs with Antigravity), `light`, `dark`, and `system` modes.
- **Global Synchronized Background Opacity (`50%–100%`)**: Updated the opacity floor from `20%` to `50%` (`85%` default) and synchronized opacity across the floating HUD, Stats Dashboard, Settings Panel, and all inner card blocks.
- **14-Day Stats Range**: Added `14d` alongside `1d / 7d / 30d` in both the Stats Dashboard and `usage_hud_control`.
- **Per-Model Timeline & Hover Cross-Filtering**: Upgraded the model breakdown into a stacked per-model timeline (`ModelTimelineChartView`) with interactive legend rows; hovering a model legend row cross-filters and highlights both the Token Trend chart and the Model Timeline chart in real time.
- **Unified Base-Model Aggregation**: Automatically strips thinking-effort (`minimal` / `low` / `medium` / `high` / `xhigh` / `extra-high` / `max`) and stacked suffixes (`tiered` / `adaptive` / `thinking`) in usage aggregation (e.g., `gemini-4-neon-high` + `gemini-4-neon-medium` → `Gemini 4 Neon`, `gemini-4-hydrogen-tiered-medium` → `Gemini 4 Hydrogen`), while preserving full model variant names on the active session HUD.

### 🐛 Fixed
- Fixed missing panel content on macOS 14+ caused by `HairlineDividerView` overdrawing sibling subviews.
- Fixed inner cards in the Stats Dashboard and Settings Panel not honoring the configured background opacity.
- Fixed model legend text rendering in black under Dark Mode instead of white.
- Fixed `StatsDrawerPanel` widening when hovering over model legend rows with long model names.
- Fixed missing regex capture group in `claude-(opus|sonnet)-(5|4-6)` rules that collapsed specific models into generic `Claude`.

---

## [v1.0.0] - 2026-12-17

Initial release of **usage-monitor** inside the `DLA94/antigravity-plugins` monorepo.

### ✨ Added
- **Configurable Bottom-Left Floating HUD**: Anchored inside Antigravity's left sidebar (`242×258` default, `200–280 px` configurable), displaying the active model, live session context progress bar (`0%` green → `50%` yellow → `100%` dark red gradient + compaction marker), separate **Gemini** & **Claude** `5h` and `weekly` official quotas via `agy usage --json` (`100%` green → `50%` yellow → `0%` dark red gradient + optional reset countdown), and today's local token usage, call count & cache hit rate.
- **Edge Reveal & Smart Auto-Hide**: Hovering near the left edge reveals the HUD; leaving all open panels for the configured delay (`3s` default; `3s / 5s / 10s / 30s`) automatically closes the Stats Dashboard, Settings Panel, and floating HUD together.
- **Adjacent `1d / 7d / 30d` Usage Stats Dashboard**: Pops out directly to the right of the floating HUD with a 2×2 Hero KPI grid, official quota cards, interactive hover-tooltip CoreGraphics stacked trend chart, Top 6 model breakdown bars, and current session context card, without registering any Antigravity sidebar (`aux_pane` / `global`) entrypoints or macOS menu-bar items.
- **Popup Settings Panel (`⚙`)**: Toggles all 8 HUD display items, auto-hide & delay settings, HUD width slider, shared background opacity synchronized identically across HUD and Stats Dashboard, and Reset Defaults with persistence in `state.json`.
- **Active-Only Session Tracking**: Follows currently running conversations and holds the last tracked session when all conversations are idle.

[v1.1.2]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.2
[v1.1.1]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.1
[v1.1.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.0
[v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0
