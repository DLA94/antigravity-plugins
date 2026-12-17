<div align="center">

# Antigravity Plugins

**面向 Google Antigravity 的高质量原生增强插件与 MCP Apps 合集。**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#插件目录)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

简体中文 | [English](./README.en.md)

[插件目录](#-插件目录) • [界面预览](#-界面与架构预览) • [快速开始](#-快速开始) • [仓库结构](#-仓库结构) • [更新日志](./CHANGELOG.md)

</div>

---

## ✨ 仓库亮点

- **开箱即用**：`plugins/` 下的每个插件均同时包含**完整源码**与**预构建单文件运行产物**（`dist/`、`plugin.json`、`mcp_config.json` 与跨平台安装脚本），克隆或下载 Release 后**无需运行 `npm install`** 即可直接使用。
- **工程化与安全**：基于 **Model Context Protocol (MCP)** 与 **MCP Apps (SEP-1865)** 构建，配置 GitHub Actions 双平台 CI（Ubuntu + macOS）、打包纯净度审计与 `SHA256SUMS.txt` 校验。

---

## 📦 插件目录

| 插件 | 版本 | 支持平台 | 核心能力 | 文档与下载 |
| :--- | :--- | :--- | :--- | :--- |
| **[usage-monitor](./plugins/usage-monitor)** | `1.0.0` | `macOS` | 原生毛玻璃悬浮 HUD：贴靠左侧边栏显示当前模型、实时会话上下文（渐变进度条 + 压缩线）、Gemini/Claude 独立 `5h`/周官方配额、边缘呼出与全联动自动隐藏；支持独立弹出配置面板与右侧 `1d/7d/30d` 统计仪表盘。 | [中文文档](./plugins/usage-monitor/README.md) · [English](./plugins/usage-monitor/README.en.md) |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | `macOS` · `Windows` · `Linux` | 在 Antigravity 对话中将 `.doc`/`.docx`、`.pdf`、`.ppt`/`.pptx`、`.xls`/`.xlsx`、`.wps` 链接渲染为可点击卡片，一键拉起本机 **WPS Office**、**Microsoft Office** 或系统默认应用打开。 | [中文文档](./plugins/office-opener/README.md) · [English](./plugins/office-opener/README.en.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |

---

## 🖼 界面与架构预览

### `usage-monitor` 原生悬浮监控与统计仪表盘

<div align="center">
  <img src="./plugins/usage-monitor/assets/preview-overview.png" alt="Usage Monitor 原生悬浮面板、统计详情仪表盘与配置面板总览" width="920" />
</div>

### `office-opener` 对话文档桥接原理

```mermaid
flowchart LR
    User["点击对话中的文档链接\n(.docx / .pdf / .pptx / .xlsx / .wps)"] --> Card["对话内嵌 MCP App 卡片\n(present_documents)"]
    Card -->|JSON-RPC tools/call| Server["本地 MCP Server\n(office-opener)"]
    Server -->|"macOS: /usr/bin/open -b\nWindows: spawn(exe) / cmd start\nLinux: wps / libreoffice / xdg-open"| Native["WPS Office / Microsoft Office / 系统默认应用"]
```

---

## 🚀 快速开始

> **前置环境：** 本机需安装 [Node.js](https://nodejs.org/) **>= 18**（`usage-monitor` 需 macOS；`office-opener` 全平台通用）。

### 方式一：让 Antigravity / AI 助手自动安装（推荐）

将下方提示词复制发给 **Antigravity**（替换所需插件名 `usage-monitor` 或 `office-opener`）：

```text
请帮我从 https://github.com/DLA94/antigravity-plugins 安装 `usage-monitor`（或 `office-opener`）插件：
1. 检查本机是否已安装 Node.js >= 18。
2. 浅克隆 https://github.com/DLA94/antigravity-plugins.git 到临时目录（或下载对应 Release 压缩包）。
3. 进入对应插件目录执行 `./install.sh`（macOS/Linux）或 `powershell -ExecutionPolicy Bypass -File .\install.ps1`（Windows）完成全局安装，并清理临时目录。
4. 验证 `~/.gemini/config/plugins/` 下插件文件是否完整并汇报结果。
```

### 方式二：使用安装脚本 / Antigravity CLI

```bash
git clone --depth 1 https://github.com/DLA94/antigravity-plugins.git
cd antigravity-plugins/plugins/usage-monitor   # 或 plugins/office-opener

# macOS / Linux
chmod +x install.sh && ./install.sh

# Windows PowerShell（仅 office-opener）
powershell -ExecutionPolicy Bypass -File .\install.ps1

# 或使用 Antigravity CLI
agy plugin install .
```

<details>
<summary><b>方式三：手动复制与团队项目级共享（点击展开）</b></summary>

- **手动全局安装**：将 `plugins/<plugin-name>/` 整个目录复制到：
  - macOS / Linux：`~/.gemini/config/plugins/<plugin-name>/`
  - Windows：`%USERPROFILE%\.gemini\config\plugins\<plugin-name>\`
- **团队工作区共享**：将 `plugins/<plugin-name>/` 放入项目仓库的 `.agents/plugins/<plugin-name>/` 目录并提交到 Git，团队成员克隆后即可自动生效。

</details>

---

## 📁 仓库结构

```text
antigravity-plugins/
├── .github/workflows/ci.yml        # GitHub Actions CI（Ubuntu + macOS 自动构建、打包与测试）
├── .gitignore
├── LICENSE                         # MIT 开源协议
├── README.md                       # 简体中文主介绍页
├── README.en.md                    # English documentation
├── CHANGELOG.md                    # 简体中文主更新日志
├── CHANGELOG.en.md                 # English changelog
└── plugins/
    ├── usage-monitor/              # macOS 原生悬浮监控插件
    │   ├── plugin.json             # Antigravity 插件清单
    │   ├── mcp_config.json         # MCP 服务配置（零右侧栏入口）
    │   ├── dist/                   # 预构建 server.cjs + macOS usage-hud 二进制
    │   ├── assets/                 # 图标与 README 预览截图
    │   ├── bin/start.sh            # macOS/Linux 桌面端 Node 路径自动探测脚本
    │   ├── install.sh / uninstall.sh
    │   ├── scripts/                # 构建、打包、安装与 MCP 集成测试脚本
    │   └── src/                    # TypeScript 数据引擎 + Swift 原生悬浮窗源码
    └── office-opener/              # 跨平台文档打开器插件
        ├── plugin.json             # Antigravity 插件清单
        ├── mcp_config.json         # 跨平台 MCP 服务配置
        ├── dist/                   # 预构建单文件产物（server.cjs + app.html）
        ├── rules/AGENTS.md         # 自动激活的文档展示规则
        ├── assets/logo.svg         # 插件图标
        ├── bin/start.sh            # macOS/Linux 桌面端 Node 路径自动探测脚本
        ├── install.sh / .ps1       # 跨平台一键安装与卸载脚本
        ├── scripts/                # 构建、打包、安装与 MCP 集成测试脚本
        └── src/                    # TypeScript MCP Server 与 MCP App UI 源码
```

---

## 🛠 本地开发与打包

```bash
cd plugins/usage-monitor   # 或 plugins/office-opener
npm ci
npm run typecheck          # TypeScript 类型检查
npm run package            # 重新构建 dist/ 并生成 release/*.zip, *.tar.gz 与 SHA256SUMS.txt
npm test                   # 运行 Stdio MCP 协议、打包纯净度与安装卸载闭环测试
```

---

## 📄 更新日志与开源协议

- 完整版本变更记录见 [CHANGELOG.md](./CHANGELOG.md)（[English](./CHANGELOG.en.md)）。
- 本项目基于 [MIT License](./LICENSE) 开源。
