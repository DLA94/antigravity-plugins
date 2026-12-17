# Changelog

[简体中文](./CHANGELOG.md) | English

All notable changes to plugins in this repository are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and each plugin follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## 📋 Release Summary

| Tag | Date | Plugin | Summary |
| :--- | :--- | :--- | :--- |
| `[usage-monitor-v1.0.0]` | `2026-12-17` | `usage-monitor` | Initial release: macOS native floating HUD, popup settings panel, and adjacent stats dashboard |
| `[office-opener-v1.0.0]` | `2026-12-17` | `office-opener` | Initial release: cross-platform Office / PDF launcher MCP App |

---

## [Unreleased]

- Placeholder for upcoming Antigravity plugins and improvements.

---

## [usage-monitor-v1.0.0] - 2026-12-17

Initial release of **usage-monitor** inside the `DLA94/antigravity-plugins` monorepo.

### ✨ Added
- **Configurable Bottom-Left Floating HUD**: Anchored inside Antigravity's left sidebar (`242×258` default, `200–280 px` configurable), displaying the active model, live session context progress bar (`0%` green → `50%` yellow → `100%` dark red gradient + compaction marker), separate **Gemini** & **Claude** `5h` and `weekly` official quotas via `agy usage --json` (`100%` green → `50%` yellow → `0%` dark red gradient + optional reset countdown), and today's local token usage, call count & cache hit rate.
- **Edge Reveal & Smart Auto-Hide**: Hovering near the left edge reveals the HUD; leaving all open panels for the configured delay (`3s` default; `3s / 5s / 10s / 30s`) automatically closes the Stats Dashboard, Settings Panel, and floating HUD together.
- **Adjacent `1d / 7d / 30d` Usage Stats Dashboard**: Pops out directly to the right of the floating HUD with a 2×2 Hero KPI grid, official quota cards, interactive hover-tooltip CoreGraphics stacked trend chart, Top 6 model breakdown bars, and current session context card, without registering any Antigravity sidebar (`aux_pane` / `global`) entrypoints or macOS menu-bar items.
- **Popup Settings Panel (`⚙`)**: Toggles all 8 HUD display items, auto-hide & delay settings, HUD width slider, shared background opacity (`20%–100%` synchronized identically across HUD and Stats Dashboard), and Reset Defaults with persistence in `state.json`.
- **Active-Only Session Tracking**: Follows currently running conversations and holds the last tracked session when all conversations are idle.

---

## [office-opener-v1.0.0] - 2026-12-17

Initial public release of **office-opener** inside the `DLA94/antigravity-plugins` monorepo.

### ✨ Added
- **Inline Clickable Document Card (`present_documents`)**: Renders an interactive MCP App (`ui://office-opener/viewer.html`) directly inside Antigravity chat with format badges, file sizes, paths, and one-click launch.
- **Side Pane Launcher (`open_document_launcher`)**: Persistent auxiliary pane tool allowing users to paste local paths or `file://` URIs, browse recently opened documents, and scan local folders.
- **Direct Launch & File Manager Reveal (`open_document`, `reveal_in_finder`)**: Model- and UI-callable tools to launch specific documents or reveal them in macOS Finder, Windows Explorer, or Linux file managers.
- **Cross-Platform App Detection & Launching**: Supports macOS (WPS / Microsoft Office / Preview / iWork), Windows (WPS / Microsoft Office / `cmd start`), and Linux (WPS / LibreOffice / `xdg-open`).
- **Persistent Default Opener Preference (`set_default_app`)** and **Always-On Plugin Rule (`rules/AGENTS.md`)**.

### 🔒 Security & Packaging
- Enforces a strict document extension allowlist and invokes OS launchers strictly via `execFile` / `spawn` argument arrays.
- Self-contained HTML frontend compliant with `default-src 'none'` CSP, pre-bundled `dist/server.cjs` & `dist/app.html`, cross-platform installers, and Ubuntu + macOS CI.

[Unreleased]: https://github.com/DLA94/antigravity-plugins/compare/usage-monitor-v1.0.0...HEAD
[usage-monitor-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0
[office-opener-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0
