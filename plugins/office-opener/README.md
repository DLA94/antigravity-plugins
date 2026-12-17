<div align="center">

<img src="./assets/logo.svg" alt="Office Opener Logo" width="72" height="72" />

# office-opener（WPS / Office 文档打开器）

**让 Antigravity 对话中的 `.doc`/`.docx`、`.pdf`、`.ppt`/`.pptx`、`.xls`/`.xlsx`、`.wps` 链接一键直开本地办公软件**

[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#-支持平台与办公软件)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![MCP Apps](https://img.shields.io/badge/MCP%20Apps-SEP--1865-blue.svg)](#-mcp-工具一览)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

简体中文 | [English](./README.en.md) | [← 返回仓库首页](../../README.md)

[核心功能](#-核心功能) • [支持平台](#-支持平台与办公软件) • [安装方式](#-安装方式) • [MCP 工具](#-mcp-工具一览) • [开发与测试](#-本地开发与测试)

</div>

---

## ✨ 核心功能

- **对话内嵌可点击文档卡片（`present_documents`）**：在回复中渲染自适应明暗主题的交互式 MCP App 卡片，带格式徽标、文件体积与路径，点击即可直接拉起本地办公软件，告别无法预览二进制文档的 `file://` 页面。
- **侧边栏文档打开器（`open_document_launcher`）**：可在侧边栏 `+` 菜单常驻打开「WPS / Office 文档打开器」，支持粘贴本地路径或 `file://` 链接直开、查看最近文档以及扫描本地目录。
- **直开与文件管理器定位（`open_document`、`reveal_in_finder`）**：支持模型或用户直接调用 WPS / Office 打开指定文档，或在访达 / 资源管理器 / 文件管理器中选中定位。
- **默认打开方式记忆**：支持在卡片顶部切换 `智能推荐`、`WPS Office`、`Microsoft Office`、`系统默认`，偏好跨会话持久化保存。
- **零运行时外部依赖**：服务端与前端已预打包为单文件 `dist/server.cjs` 与 `dist/app.html`，本机仅需 **Node.js >= 18**。

---

## 🖥 支持平台与办公软件

| 系统平台 | 自动探测的应用 | 系统默认回退 | 文件管理器定位 |
| :--- | :--- | :--- | :--- |
| **macOS** | WPS Office、Microsoft Word / PowerPoint / Excel、预览 (Preview)、Pages / Keynote / Numbers | `/usr/bin/open` | 访达 (`open -R`) |
| **Windows** | WPS Office (`ksolaunch.exe` / `wps.exe`)、Microsoft Word / PowerPoint / Excel | `cmd.exe /c start ""` | 资源管理器 (`explorer.exe /select,`) |
| **Linux** | WPS (`wps` / `wpp` / `et` / `wpspdf`)、LibreOffice | `xdg-open` | `xdg-open <dir>` |

> **支持扩展名：** `.doc`、`.docx`、`.docm`、`.dotx`、`.wps`、`.rtf`、`.odt`、`.pdf`、`.ppt`、`.pptx`、`.pptm`、`.dps`、`.odp`、`.key`、`.xls`、`.xlsx`、`.xlsm`、`.et`、`.ods`、`.csv`、`.pages`、`.numbers`、`.md`、`.txt`。

---

## 🚀 安装方式

> **前置条件：** 本机已安装 [Node.js](https://nodejs.org/) **>= 18**。

### 方式一：让 Antigravity / AI 助手自动安装（推荐）

```text
请帮我从 https://github.com/DLA94/antigravity-plugins 安装 `office-opener` 插件：
1. 检查本机是否已安装 Node.js >= 18。
2. 从 GitHub Releases 下载最新的 `office-opener-v*.zip`（或浅克隆 https://github.com/DLA94/antigravity-plugins.git 到临时目录）。
3. 根据当前系统执行 `./install.sh`（macOS/Linux）或 `powershell -ExecutionPolicy Bypass -File .\install.ps1`（Windows）完成全局安装，并清理临时目录。
4. 检查插件目录文件是否完整，并告诉我如何开始使用。
```

### 方式二：安装脚本一键安装

- **macOS / Linux：**
  ```bash
  chmod +x install.sh && ./install.sh
  # 如需仅安装到单个项目工作区：
  ./install.sh --workspace /path/to/your-project
  ```
- **Windows (PowerShell)：**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  # 如需仅安装到单个项目工作区：
  powershell -ExecutionPolicy Bypass -File .\install.ps1 -Workspace C:\path\to\your-project
  ```

### 方式三：使用 Antigravity CLI (`agy`) 安装

```bash
agy plugin install .
```

<details>
<summary><b>方式四：手动复制到全局插件目录（点击展开）</b></summary>

将本目录（包含 `plugin.json`、`mcp_config.json`、`dist/`、`rules/`、`assets/`、`bin/`）复制到：
- **macOS / Linux：** `~/.gemini/config/plugins/office-opener/`
- **Windows：** `%USERPROFILE%\.gemini\config\plugins\office-opener\`

</details>

---

## 🔧 MCP 工具一览

| 工具名 | 可见范围 | 说明 |
| :--- | :--- | :--- |
| `present_documents` | 模型 + 前端 | 在对话中渲染可点击直开的文档卡片 |
| `open_document_launcher` | 模型 + 前端 (`aux_pane`) | 在侧边栏打开交互面板，支持粘贴直开、最近文档与目录扫描 |
| `open_document` | 模型 + 前端 | 使用 `auto`、`wps`、`office`、`system` 或具体应用打开本地文档 |
| `reveal_in_finder` | 模型 + 前端 | 在访达 / 资源管理器 / 文件管理器中定位选中文件 |
| `set_default_app` | 仅前端 | 保存默认打开方式偏好（`auto`、`wps`、`office`、`system`） |
| `scan_directory` | 仅前端 | 扫描指定本地目录（最大深度 3 层）中的 Office / PDF 文档 |

---

## 🧹 卸载与开发

### 卸载

- **macOS / Linux：** 执行 `./uninstall.sh`（或删除 `~/.gemini/config/plugins/office-opener`）
- **Windows：** 执行 `powershell -ExecutionPolicy Bypass -File .\uninstall.ps1`（或删除 `%USERPROFILE%\.gemini\config\plugins\office-opener`）

### 本地开发与测试

```bash
npm ci
npm run typecheck
npm run package
npm test
```

## 📄 开源协议

[MIT](./LICENSE)
