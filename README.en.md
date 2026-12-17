<div align="center">

# Antigravity Plugins

**High-craft native plugins and MCP Apps for Google Antigravity.**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#plugin-catalog)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

[简体中文](./README.md) | English

[Plugin Catalog](#-plugin-catalog) • [Showcase](#-showcase) • [Quick Start](#-quick-start) • [Repository Structure](#-repository-structure) • [Changelog](./CHANGELOG.en.md)

</div>

---

## ✨ Highlights

- **Zero-Hassle Distribution**: Every plugin under `plugins/` ships with both **full source code** and **pre-built runtime artifacts** (`dist/`, `plugin.json`, `mcp_config.json`, and installers), ready to use without running `npm install`.
- **Engineered & Audited**: Built on **Model Context Protocol (MCP)** and **MCP Apps (SEP-1865)** with Ubuntu + macOS CI, release hygiene checks, and `SHA256SUMS.txt` verification.

---

## 📦 Plugin Catalog

| Plugin | Version | Platforms | Description | Docs & Download |
| :--- | :--- | :--- | :--- | :--- |
| **[usage-monitor](./plugins/usage-monitor)** | `1.0.0` | `macOS` | Native floating HUD anchored to Antigravity's left sidebar: live session context bar, separate Gemini/Claude `5h` & weekly quotas, edge auto-hide, dedicated popup settings panel (display toggles, width & shared opacity), and adjacent `1d/7d/30d` usage dashboard. | [English](./plugins/usage-monitor/README.en.md) · [中文文档](./plugins/usage-monitor/README.md) |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | `macOS` · `Windows` · `Linux` | Renders `.doc`/`.docx`, `.pdf`, `.ppt`/`.pptx`, `.xls`/`.xlsx`, and `.wps` links inline inside Antigravity chat as clickable cards to launch **WPS Office**, **Microsoft Office**, or the system default app. | [English](./plugins/office-opener/README.en.md) · [中文文档](./plugins/office-opener/README.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |

---

## 🖼 Showcase

### `usage-monitor` Native Floating HUD, Dashboard & Settings

<div align="center">
  <img src="./plugins/usage-monitor/assets/preview-overview.png" alt="Usage Monitor native floating HUD, stats dashboard, and settings panel overview" width="920" />
</div>

### `office-opener` Architecture

```mermaid
flowchart LR
    User["Click Document Link in Chat\n(.docx / .pdf / .pptx / .xlsx / .wps)"] --> Card["Inline MCP App Card\n(present_documents)"]
    Card -->|JSON-RPC tools/call| Server["Local MCP Server\n(office-opener)"]
    Server -->|"macOS: /usr/bin/open -b\nWindows: spawn(exe) / cmd start\nLinux: wps / libreoffice / xdg-open"| Native["WPS Office / Microsoft Office / System Default"]
```

---

## 🚀 Quick Start

> **Prerequisite:** [Node.js](https://nodejs.org/) **>= 18** (`usage-monitor` targets macOS; `office-opener` supports macOS, Windows, and Linux).

### Option 1: Ask Antigravity / AI Agent to Install (Easiest)

Paste the prompt below into **Antigravity** (replace the plugin name as needed):

```text
Please install the `usage-monitor` (or `office-opener`) plugin from https://github.com/DLA94/antigravity-plugins:
1. Verify Node.js >= 18 is installed.
2. Shallow-clone https://github.com/DLA94/antigravity-plugins.git to a temporary folder (or download the release archive).
3. Run `./install.sh` (macOS/Linux) or `powershell -ExecutionPolicy Bypass -File .\install.ps1` (Windows) inside the plugin directory, then clean up temporary files.
4. Verify the installed files under `~/.gemini/config/plugins/` and confirm readiness.
```

### Option 2: Installer Script or Antigravity CLI

```bash
git clone --depth 1 https://github.com/DLA94/antigravity-plugins.git
cd antigravity-plugins/plugins/usage-monitor   # or plugins/office-opener

# macOS / Linux
chmod +x install.sh && ./install.sh

# Windows PowerShell (office-opener)
powershell -ExecutionPolicy Bypass -File .\install.ps1

# Or via Antigravity CLI
agy plugin install .
```

<details>
<summary><b>Option 3: Manual Global Copy & Team Workspace Sharing (Click to expand)</b></summary>

- **Manual Global Copy**: Copy `plugins/<plugin-name>/` into:
  - macOS / Linux: `~/.gemini/config/plugins/<plugin-name>/`
  - Windows: `%USERPROFILE%\.gemini\config\plugins\<plugin-name>\`
- **Team Workspace Sharing**: Copy `plugins/<plugin-name>/` into `.agents/plugins/<plugin-name>/` inside your repository and commit it to Git.

</details>

---

## 📁 Repository Structure

```text
antigravity-plugins/
├── .github/workflows/ci.yml        # Automated typecheck, packaging & MCP integration tests (Ubuntu + macOS)
├── .gitignore
├── LICENSE                         # MIT License
├── README.md                       # Primary Simplified Chinese README
├── README.en.md                    # English documentation
├── CHANGELOG.md                    # Primary Simplified Chinese CHANGELOG
├── CHANGELOG.en.md                 # English changelog
└── plugins/
    ├── usage-monitor/              # macOS native floating HUD plugin
    │   ├── plugin.json             # Antigravity plugin manifest
    │   ├── mcp_config.json         # MCP server entry (zero sidebar clutter)
    │   ├── dist/                   # Pre-built server.cjs + macOS usage-hud binary
    │   ├── assets/                 # Icon & README preview screenshots
    │   ├── bin/start.sh            # macOS/Linux Node path resolver for GUI apps
    │   ├── install.sh / uninstall.sh
    │   ├── scripts/                # Build, package, install, and MCP test scripts
    │   └── src/                    # TypeScript data engine + Swift native HUD source
    └── office-opener/              # Cross-platform Office/PDF opener plugin
        ├── plugin.json             # Antigravity plugin manifest
        ├── mcp_config.json         # Cross-platform MCP server entry
        ├── dist/                   # Pre-built server.cjs + self-contained app.html
        ├── rules/AGENTS.md         # Always-on agent rule for Office/PDF links
        ├── assets/logo.svg         # Plugin icon
        ├── bin/start.sh            # macOS/Linux Node path resolver for GUI apps
        ├── install.sh / .ps1       # Cross-platform installers & uninstallers
        ├── scripts/                # Build, package, install, and MCP test scripts
        └── src/                    # TypeScript MCP server & MCP App UI source
```

---

## 🛠 Development & Packaging

```bash
cd plugins/usage-monitor   # or plugins/office-opener
npm ci
npm run typecheck          # Verify TypeScript types
npm run package            # Rebuild dist/ and generate clean release zip/tar.gz + SHA256SUMS.txt
npm test                   # Run Stdio MCP protocol, hygiene & installer round-trip tests
```

---

## 📄 Changelog & License

- See [CHANGELOG.en.md](./CHANGELOG.en.md) ([更新日志](./CHANGELOG.md)) for full release notes.
- Licensed under the [MIT License](./LICENSE).
