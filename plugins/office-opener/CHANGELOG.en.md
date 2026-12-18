# Changelog

[简体中文](./CHANGELOG.md) | English | [← Back to Plugin Docs](./README.en.md)

All notable changes to **office-opener** are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this plugin follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## 📋 Release Summary

| Tag | Date | Summary |
| :--- | :--- | :--- |
| `[v1.0.0]` | `2026-12-17` | Initial release: cross-platform Office / PDF launcher MCP App |

---

## [v1.0.0] - 2026-12-17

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

[v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0
