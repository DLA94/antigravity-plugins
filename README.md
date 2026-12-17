<div align="center">

# Antigravity Plugins

**Practical, cross-platform plugins and MCP Apps for Google Antigravity.**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#plugin-catalog)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

English | [简体中文](./README.zh-CN.md)

</div>

---

## Overview

`antigravity-plugins` is a curated monorepo of self-contained, zero-hassle plugins for **Google Antigravity** built on the **Model Context Protocol (MCP)** and **MCP Apps (SEP-1865)**.

Each plugin under `plugins/` ships with both its **TypeScript source** and **pre-built runtime artifacts** (`dist/`, `plugin.json`, `mcp_config.json`, and cross-platform installers), so users can install directly without running `npm install` or compiling anything locally.

---

## Plugin Catalog

| Plugin | Version | Platforms | Description | Docs & Download |
| :--- | :--- | :--- | :--- | :--- |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | macOS · Windows · Linux | Click `.doc`/`.docx`, `.pdf`, `.ppt`/`.pptx`, `.xls`/`.xlsx`, and `.wps` links directly inside Antigravity chat to launch **WPS Office**, **Microsoft Office**, or the system default app. | [Docs](./plugins/office-opener/README.md) · [中文文档](./plugins/office-opener/README.zh-CN.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |
| **[usage-monitor](./plugins/usage-monitor)** | `1.0.0` | macOS | Configurable bottom-left floating HUD (model, live session context, separate Gemini/Claude 5h & weekly quotas, edge auto-hide), popup settings panel with shared opacity & width controls, and adjacent `1d/7d/30d` usage dashboard. | [Docs](./plugins/usage-monitor/README.md) · [中文文档](./plugins/usage-monitor/README.zh-CN.md) |

---

## Why `office-opener`?

Antigravity's built-in file preview is designed for source code, plain text, and images. Clicking a local `.docx`, `.pdf`, or `.pptx` `file://` link in chat fails to preview binary Office documents directly.

```mermaid
flowchart LR
    User["Click Document Link in Chat\n(.docx / .pdf / .pptx / .xlsx)"] --> Card["Inline MCP App Card\n(present_documents)"]
    Card -->|JSON-RPC tools/call| Server["Local MCP Server\n(office-opener)"]
    Server -->|"macOS: /usr/bin/open -b\nWindows: spawn(exe) / cmd start\nLinux: wps / libreoffice / xdg-open"| Native["WPS Office / Microsoft Office / System Default"]
```

---

## Quick Start

> **Prerequisite:** [Node.js](https://nodejs.org/) **>= 18** installed on your machine.

### Option 1: Install with Antigravity / AI Agent (Easiest)

Copy and paste the prompt below into **Antigravity** (or any coding agent with terminal access):

```text
Please help me install the `office-opener` plugin from https://github.com/DLA94/antigravity-plugins:
1. Check that Node.js >= 18 is installed.
2. Download the latest `office-opener-v*.zip` from GitHub Releases (or shallow-clone https://github.com/DLA94/antigravity-plugins.git to a temporary folder).
3. Run `install.sh` (on macOS/Linux) or `powershell -ExecutionPolicy Bypass -File .\install.ps1` (on Windows) to install it globally, then clean up temporary files.
4. Verify the plugin files exist under `~/.gemini/config/plugins/office-opener` (or `%USERPROFILE%\.gemini\config\plugins\office-opener`) and report the result.
```

### Option 2: Install from GitHub Release

1. Download `office-opener-v1.0.0.zip` (or `.tar.gz`) from [Releases](https://github.com/DLA94/antigravity-plugins/releases).
2. Extract the archive and run the installer inside the `office-opener` directory:

- **macOS / Linux:**
  ```bash
  chmod +x install.sh && ./install.sh
  ```
- **Windows (PowerShell):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  ```

### Option 3: Install via Antigravity CLI (`agy`)

```bash
# Clone the repo and install directly from the plugin directory
git clone https://github.com/DLA94/antigravity-plugins.git
agy plugin install ./antigravity-plugins/plugins/office-opener
```

### Option 4: Manual Global Copy

Copy `plugins/office-opener/` directly into your global Antigravity plugins folder:

- **macOS / Linux:** `~/.gemini/config/plugins/office-opener/`
- **Windows:** `%USERPROFILE%\.gemini\config\plugins\office-opener\`

### Option 5: Team Workspace Sharing

Copy `plugins/office-opener/` into your project's `.agents/plugins/office-opener/` directory and commit it to Git so every teammate gets it automatically.

---

## Repository Structure

```text
antigravity-plugins/
├── .github/workflows/ci.yml        # Automated typecheck, packaging & MCP integration tests (Ubuntu + macOS)
├── .gitignore
├── LICENSE                         # MIT License
├── README.md                       # English documentation
├── README.zh-CN.md                 # Simplified Chinese documentation
├── CHANGELOG.md                    # English changelog
├── CHANGELOG.zh-CN.md              # Simplified Chinese changelog
└── plugins/
    ├── office-opener/              # Installable plugin root + full source
    │   ├── plugin.json             # Antigravity plugin manifest
    │   ├── mcp_config.json         # Cross-platform MCP server entry
    │   ├── dist/                   # Pre-built server.cjs + self-contained app.html
    │   ├── rules/AGENTS.md         # Always-on agent rule for Office/PDF links
    │   ├── assets/logo.svg         # Plugin icon
    │   ├── bin/start.sh            # macOS/Linux Node path resolver for GUI apps
    │   ├── install.sh / .ps1       # Cross-platform installers & uninstallers
    │   ├── scripts/                # Build, package, install, and MCP test scripts
    │   └── src/                    # TypeScript MCP server & MCP App UI source
    └── usage-monitor/              # macOS native floating HUD plugin
        ├── plugin.json             # Antigravity plugin manifest
        ├── mcp_config.json         # MCP server entry (zero sidebar clutter)
        ├── dist/                   # Pre-built server.cjs + macOS usage-hud binary
        ├── assets/logo.svg         # Plugin icon
        ├── bin/start.sh            # macOS/Linux Node path resolver for GUI apps
        ├── install.sh / uninstall.sh # Installer & uninstaller
        ├── scripts/                # Build, package, install, and MCP test scripts
        └── src/                    # TypeScript data engine + Swift native HUD source
```

---

## Development & Packaging

```bash
cd plugins/office-opener # or plugins/usage-monitor
npm ci
npm run typecheck   # Verify TypeScript types
npm run package     # Rebuild dist/ and generate clean release zip/tar.gz + SHA256SUMS.txt
npm test            # Run Stdio MCP protocol, hygiene & installer round-trip tests
```

---

## Changelog & License

- See [CHANGELOG.md](./CHANGELOG.md) ([更新日志](./CHANGELOG.zh-CN.md)) for full release notes.
- Licensed under the [MIT License](./LICENSE).
