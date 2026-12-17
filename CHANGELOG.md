# Changelog

English | [简体中文](./CHANGELOG.zh-CN.md)

All notable changes to plugins in this repository are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and each plugin follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

- Placeholder for upcoming Antigravity plugins and improvements.

---

## [usage-monitor-v1.0.0] - 2026-12-17

Initial release of **usage-monitor** inside the `DLA94/antigravity-plugins` monorepo.

### Added
- **Configurable Bottom-Left Floating HUD**: Anchored inside Antigravity's left sidebar (`242×258` default, `200–280 px` configurable), showing active model, live session context progress bar (`0%` green → `50%` yellow → `100%` dark red gradient + compaction marker), separate **Gemini** & **Claude** `5h` and `weekly` official quotas via `agy usage --json` (`100%` green → `50%` yellow → `0%` dark red gradient + optional reset countdown), and today's local token usage, call count & cache hit rate.
- **Edge Reveal & Smart Auto-Hide**: Hovering near the left edge reveals the HUD; leaving all open panels for the configured delay (`3s` default; `3s / 5s / 10s / 30s`) automatically closes the Stats Dashboard, Settings Panel, and floating HUD together.
- **Adjacent `1d / 7d / 30d` Usage Stats Dashboard**: Pops out directly to the right of the floating HUD with a 2×2 Hero KPI grid, official quota cards, interactive hover-tooltip CoreGraphics stacked trend chart, Top 6 model breakdown bars, and current session context card, without registering any Antigravity sidebar (`aux_pane` / `global`) entrypoints or macOS menu-bar items.
- **Popup Settings Panel (`⚙`)**: Toggles all 8 HUD display items, auto-hide & delay settings, HUD width slider, shared background opacity (`20%–100%` synchronized identically across HUD and Stats Dashboard), and Reset Defaults with persistence in `state.json`.
- **Active-Only Session Tracking**: Follows currently running conversations and holds the last tracked session when all conversations are idle.

---

## [office-opener-v1.0.0] - 2026-12-17

Initial public release of **office-opener** inside the `DLA94/antigravity-plugins` monorepo.

### Added
- **Inline Clickable Document Card (`present_documents`)**: Renders an interactive MCP App (`ui://office-opener/viewer.html`) directly inside Antigravity chat with format badges (`DOCX`, `PDF`, `PPTX`, `XLSX`, `WPS`), file sizes, paths, and one-click launch.
- **Side Pane Launcher (`open_document_launcher`)**: Persistent auxiliary pane tool allowing users to paste local paths or `file://` URIs, browse recently opened/presented documents, and scan local folders.
- **Direct Launch & File Manager Reveal (`open_document`, `reveal_in_finder`)**: Model- and UI-callable tools to launch specific documents or reveal them in macOS Finder, Windows Explorer, or Linux file managers.
- **Cross-Platform App Detection & Launching**:
  - **macOS (`darwin`)**: Detects WPS Office (`com.kingsoft.wpsoffice.mac`), Microsoft Word/PowerPoint/Excel, Apple Preview, Pages, Keynote, and Numbers via `/usr/bin/open`.
  - **Windows (`win32`)**: Detects WPS Office (`ksolaunch.exe` / `office6\wps.exe`), Microsoft Office (`WINWORD.EXE` / `POWERPNT.EXE` / `EXCEL.EXE`), and system default (`cmd.exe /c start ""`) using detached spawning.
  - **Linux (`linux`)**: Detects WPS (`wps` / `wpp` / `et` / `wpspdf`), LibreOffice, and `xdg-open`.
- **Persistent Default Opener Preference (`set_default_app`)**: Saves user preference (`auto`, `wps`, `office`, `system`) in `${PLUGIN_DATA}/preferences.json`.
- **Always-On Plugin Rule (`rules/AGENTS.md`)**: Guides Antigravity to present clickable opener cards whenever Office/PDF files are generated or referenced.
- **Self-Contained Distribution & Installers**: Pre-bundled single-file `dist/server.cjs` and `dist/app.html` (no `node_modules` required at runtime), plus `install.sh` / `uninstall.sh` (macOS/Linux) and `install.ps1` / `uninstall.ps1` (Windows).
- **CI & Packaging**: GitHub Actions workflow across `ubuntu-latest` and `macos-latest`, automated hygiene checks, clean `.zip` / `.tar.gz` archives, and `SHA256SUMS.txt`.

### Security
- Enforces a strict document extension allowlist (rejects executables and scripts such as `.sh`).
- Invokes OS launchers strictly via `execFile` / `spawn` argument arrays (zero shell string interpolation).
- Bundles the MCP App UI into a single self-contained HTML file with zero external network scripts or stylesheets, compliant with `default-src 'none'` CSP.

[Unreleased]: https://github.com/DLA94/antigravity-plugins/compare/usage-monitor-v1.0.0...HEAD
[usage-monitor-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0
[office-opener-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0
