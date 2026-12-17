<div align="center">

<img src="./assets/logo.svg" alt="Office Opener Logo" width="72" height="72" />

# office-opener

**Launch `.doc`/`.docx`, `.pdf`, `.ppt`/`.pptx`, `.xls`/`.xlsx`, and `.wps` files directly inside Antigravity conversations using WPS Office, Microsoft Office, or your system default app.**

[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#-supported-platforms--apps)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![MCP Apps](https://img.shields.io/badge/MCP%20Apps-SEP--1865-blue.svg)](#-mcp-tools-reference)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[简体中文](./README.md) | English | [← Back to Antigravity Plugins](../../README.en.md)

[Features](#-features) • [Supported Platforms](#-supported-platforms--apps) • [Installation](#-installation) • [MCP Tools](#-mcp-tools-reference) • [Development](#-development)

</div>

---

## ✨ Features

- **Inline Clickable Document Cards (`present_documents`)**: Renders a compact, theme-aware MCP App card in chat. Clicking any document link invokes the OS launcher directly—no broken built-in preview and no blank browser tabs.
- **Side Pane Launcher (`open_document_launcher`)**: Open **"WPS / Office 文档打开器"** from the side pane `+` menu to paste any local path or `file://` URI, browse recent documents, or scan a local directory.
- **Direct Launch & File Manager Reveal (`open_document`, `reveal_in_finder`)**: Ask Antigravity directly to open a file in WPS/Office or reveal it in Finder / Explorer / Linux file manager.
- **Persistent Default Opener**: Switch between `Smart Auto`, `WPS Office`, `Microsoft Office`, and `System Default` from the card header; your choice is saved across sessions.
- **Zero Runtime Dependencies**: Pre-bundled `dist/server.cjs` and self-contained `dist/app.html` require only **Node.js >= 18**.

---

## 🖥 Supported Platforms & Apps

| Platform | Supported Apps | System Fallback | File Manager Reveal |
| :--- | :--- | :--- | :--- |
| **macOS** | WPS Office, Microsoft Word / PowerPoint / Excel, Preview, Pages / Keynote / Numbers | `/usr/bin/open` | Finder (`open -R`) |
| **Windows** | WPS Office (`ksolaunch.exe` / `wps.exe`), Microsoft Word / PowerPoint / Excel | `cmd.exe /c start ""` | Explorer (`explorer.exe /select,`) |
| **Linux** | WPS (`wps` / `wpp` / `et` / `wpspdf`), LibreOffice | `xdg-open` | `xdg-open <dir>` |

> **Supported extensions:** `.doc`, `.docx`, `.docm`, `.dotx`, `.wps`, `.rtf`, `.odt`, `.pdf`, `.ppt`, `.pptx`, `.pptm`, `.dps`, `.odp`, `.key`, `.xls`, `.xlsx`, `.xlsm`, `.et`, `.ods`, `.csv`, `.pages`, `.numbers`, `.md`, `.txt`.

---

## 🚀 Installation

> **Prerequisite:** [Node.js](https://nodejs.org/) **>= 18**.

### Method 1: Ask Antigravity / AI Agent to Install (Easiest)

```text
Please install the `office-opener` plugin from https://github.com/DLA94/antigravity-plugins:
1. Verify Node.js >= 18 is installed.
2. Download the latest `office-opener-v*.zip` from GitHub Releases (or shallow-clone https://github.com/DLA94/antigravity-plugins.git to a temp directory).
3. Run `./install.sh` (macOS/Linux) or `powershell -ExecutionPolicy Bypass -File .\install.ps1` (Windows), then clean up temp files.
4. Verify the installed plugin directory and confirm it is ready to use.
```

### Method 2: One-Click Script

- **macOS / Linux:**
  ```bash
  chmod +x install.sh && ./install.sh
  # Or install only for a specific project workspace:
  ./install.sh --workspace /path/to/your-project
  ```
- **Windows (PowerShell):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  # Or install only for a specific project workspace:
  powershell -ExecutionPolicy Bypass -File .\install.ps1 -Workspace C:\path\to\your-project
  ```

### Method 3: Antigravity CLI (`agy`)

```bash
agy plugin install .
```

<details>
<summary><b>Method 4: Manual Global Copy (Click to expand)</b></summary>

Copy this directory (`plugin.json`, `mcp_config.json`, `dist/`, `rules/`, `assets/`, `bin/`) to:
- **macOS / Linux:** `~/.gemini/config/plugins/office-opener/`
- **Windows:** `%USERPROFILE%\.gemini\config\plugins\office-opener\`

</details>

---

## 🔧 MCP Tools Reference

| Tool | Visibility | Description |
| :--- | :--- | :--- |
| `present_documents` | Model + App | Renders clickable document cards inline in chat |
| `open_document_launcher` | Model + App (`aux_pane`) | Opens the persistent side-pane launcher with quick paste, recent list, and directory scanner |
| `open_document` | Model + App | Launches a local document with `auto`, `wps`, `office`, `system`, or a specific app ID |
| `reveal_in_finder` | Model + App | Highlights the document in macOS Finder / Windows Explorer / Linux file manager |
| `set_default_app` | App only | Persists the default opener preference (`auto`, `wps`, `office`, `system`) |
| `scan_directory` | App only | Scans a local directory (depth <= 3) for Office and PDF documents |

---

## 🧹 Uninstall & Development

### Uninstall

- **macOS / Linux:** Run `./uninstall.sh` (or remove `~/.gemini/config/plugins/office-opener`)
- **Windows:** Run `powershell -ExecutionPolicy Bypass -File .\uninstall.ps1` (or remove `%USERPROFILE%\.gemini\config\plugins\office-opener`)

### Development

```bash
npm ci
npm run typecheck
npm run package
npm test
```

## 📄 License

[MIT](./LICENSE)
