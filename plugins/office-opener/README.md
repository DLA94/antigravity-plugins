<div align="center">

<img src="./assets/logo.svg" alt="Office Opener Logo" width="72" height="72" />

# office-opener（WPS / Office 文档打开器）

**让 Antigravity 对话中的 `.doc`/`.docx`、`.pdf`、`.ppt`/`.pptx`、`.xls`/`.xlsx`、`.wps` 链接一键直开本地办公软件**

[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#-支持平台与办公软件)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![MCP Apps](https://img.shields.io/badge/MCP%20Apps-SEP--1865-blue.svg)](#-mcp-工具一览)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

简体中文 | [English](./README.en.md) | [← 返回仓库首页](../../README.md)

[核心功能](#-核心功能) • [支持平台](#-支持平台与办公软件) • [安装方式](#-安装方式) • [MCP 工具](#-mcp-工具一览) • [常见问题](#-常见问题) • [更新日志](./CHANGELOG.md)

</div>

---

## ✨ 核心功能

- **对话内一键直开，告别预览报错**：自动将对话中的本地文档渲染为自适应明暗主题的交互式卡片（`present_documents`），附带格式徽标、文件大小与路径，点击即可拉起本机办公软件。
- **全平台主流办公套件覆盖**：原生探测并支持 **macOS / Windows / Linux** 下的 **WPS Office**、**Microsoft Office**、Apple Preview/iWork 与 LibreOffice，未匹配时平滑回退系统默认应用。
- **智能记忆默认打开偏好**：支持在卡片顶部一键切换 `智能推荐`、`WPS Office`、`Microsoft Office` 或 `系统默认`，偏好跨会话持久化保存。
- **侧边栏高效管理文档**：通过侧边栏 `+` 菜单打开「WPS / Office 文档打开器」，支持粘贴路径/`file://` 链接直开、查看最近记录与扫描本地目录。
- **安全沙箱与零运行依赖**：内置文档扩展名白名单与零 Shell 注入参数调用；服务端与前端已预打包为单文件，本机只需 **Node.js >= 18**。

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

### 方式一：让 Antigravity / 大模型自动安装（推荐）

直接复制下方提示词发给 **Antigravity**（或任意具备终端执行能力的 AI 助手）：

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

## ❓ 常见问题

> [!TIP]
> 以下为高频使用问题解答，直接对照排查即可。

**1. 如何固定使用 WPS Office 或 Microsoft Office 打开文档？**  
在对话内渲染的文档卡片顶部或侧边栏打开器顶部，直接切换下拉选项（`智能推荐` / `WPS Office` / `Microsoft Office` / `系统默认`），选择会自动保存并跨会话生效。

**2. 如果本机没有安装 WPS 或 Microsoft Office 会怎样？**  
插件会自动回退到系统默认关联程序（如 macOS 的「预览」或各系统默认打开方式），不会报错卡死。

**3. 为什么 `.sh`、`.exe` 等可执行文件无法通过卡片打开？**  
出于安全考虑，插件内置了严格的文档扩展名白名单，主动拦截可执行程序与脚本文件，确保不会误触发本地命令执行。

---

## 🧹 卸载方式

- **macOS / Linux：** 执行 `./uninstall.sh`（或删除 `~/.gemini/config/plugins/office-opener`）
- **Windows：** 执行 `powershell -ExecutionPolicy Bypass -File .\uninstall.ps1`（或删除 `%USERPROFILE%\.gemini\config\plugins\office-opener`）

## 📄 开源协议

[MIT](./LICENSE)
