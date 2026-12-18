<div align="center">

# Antigravity Plugins

**High-craft native plugins and MCP Apps for Google Antigravity.**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#plugin-catalog)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

[简体中文](./README.md) | English

[Highlights](#-highlights) • [Plugin Catalog](#-plugin-catalog)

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
| **[usage-monitor](./plugins/usage-monitor)** | `1.1.0` | `macOS` | Native floating HUD anchored to Antigravity's left sidebar: live session context bar, separate Gemini/Claude `5h` & weekly quotas, official solid themes (Light/Dark/System/Match Antigravity), `50%–100%` synchronized opacity, edge auto-hide, popup settings, and `1d/7d/14d/30d` usage dashboard with per-model timeline, hover cross-filtering, and base-model aggregation. | [English](./plugins/usage-monitor/README.en.md) · [中文文档](./plugins/usage-monitor/README.md) · [Changelog](./plugins/usage-monitor/CHANGELOG.en.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.0) |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | `macOS` · `Windows` · `Linux` | Renders `.doc`/`.docx`, `.pdf`, `.ppt`/`.pptx`, `.xls`/`.xlsx`, and `.wps` links inline inside Antigravity chat as clickable cards to launch **WPS Office**, **Microsoft Office**, or the system default app. | [English](./plugins/office-opener/README.en.md) · [中文文档](./plugins/office-opener/README.md) · [Changelog](./plugins/office-opener/CHANGELOG.en.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |

---

## 📄 Changelog & License

- Per-plugin release notes: [usage-monitor Changelog](./plugins/usage-monitor/CHANGELOG.en.md) ([更新日志](./plugins/usage-monitor/CHANGELOG.md)) · [office-opener Changelog](./plugins/office-opener/CHANGELOG.en.md) ([更新日志](./plugins/office-opener/CHANGELOG.md)).
- Licensed under the [MIT License](./LICENSE).
