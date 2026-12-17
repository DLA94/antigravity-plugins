<div align="center">

# Antigravity Plugins

**High-craft native plugins and MCP Apps for Google Antigravity.**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#plugin-catalog)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

[简体中文](./README.md) | English

[Highlights](#-highlights) • [Plugin Catalog](#-plugin-catalog) • [Changelog](./CHANGELOG.en.md)

</div>

---

## ✨ Highlights

- **Native-Grade Experience**: Built with native macOS floating HUD panels and MCP Apps (SEP-1865) to enhance Antigravity without cluttering your workspace.
- **Ready Out of the Box**: Every plugin ships with pre-built single-file artifacts and one-click installers—no `npm install` or local compilation required.
- **Auditable & Secure**: 100% open-source with strict OS/permission boundaries, cross-platform CI, and `SHA256SUMS.txt` release verification.

---

## 📦 Plugin Catalog

| Plugin | Version | Platforms | Description | Docs & Download |
| :--- | :--- | :--- | :--- | :--- |
| **[usage-monitor](./plugins/usage-monitor)** | `1.0.0` | `macOS` | Native floating HUD anchored to Antigravity's left sidebar: live session context bar, separate Gemini/Claude `5h` & weekly quotas, edge auto-hide, dedicated popup settings panel (display toggles, width & shared opacity), and adjacent `1d/7d/30d` usage dashboard. | [English](./plugins/usage-monitor/README.en.md) · [中文文档](./plugins/usage-monitor/README.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0) |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | `macOS` · `Windows` · `Linux` | Renders `.doc`/`.docx`, `.pdf`, `.ppt`/`.pptx`, `.xls`/`.xlsx`, and `.wps` links inline inside Antigravity chat as clickable cards to launch **WPS Office**, **Microsoft Office**, or the system default app. | [English](./plugins/office-opener/README.en.md) · [中文文档](./plugins/office-opener/README.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |

---

## 📄 Changelog & License

- See [CHANGELOG.en.md](./CHANGELOG.en.md) ([更新日志](./CHANGELOG.md)) for full release notes.
- Licensed under the [MIT License](./LICENSE).
