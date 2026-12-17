<div align="center">

# Antigravity Plugins

**面向 Google Antigravity 的跨平台实用插件与 MCP Apps 合集。**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#插件列表)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

[English](./README.md) | 简体中文

</div>

---

## 项目简介

`antigravity-plugins` 是一个基于 **Model Context Protocol (MCP)** 与 **MCP Apps (SEP-1865)** 构建的 **Google Antigravity** 跨平台插件集合仓库。

`plugins/` 下的每个插件均同时提供**完整 TypeScript 源码**与**预构建运行产物**（`dist/`、`plugin.json`、`mcp_config.json` 与跨平台安装脚本），其他用户下载或克隆后**无需运行 `npm install` 即可开箱即用**。

---

## 插件列表

| 插件名称 | 版本 | 支持平台 | 功能说明 | 文档与下载 |
| :--- | :--- | :--- | :--- | :--- |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | macOS · Windows · Linux | 在 Antigravity 对话中直接点击 `.doc`/`.docx`、`.pdf`、`.ppt`/`.pptx`、`.xls`/`.xlsx`、`.wps` 文档链接，一键拉起本机 **WPS Office**、**Microsoft Office** 或系统默认应用打开。 | [中文文档](./plugins/office-opener/README.zh-CN.md) · [English](./plugins/office-opener/README.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |
| **[usage-monitor](./plugins/usage-monitor)** | `1.0.0` | macOS | 可配置左下角悬浮 HUD（当前模型、实时会话上下文、Gemini/Claude 独立 5h/周配额、边缘自动隐藏）、独立弹出配置面板（显示项/宽度/统一透明度）及悬浮窗右侧 `1d/7d/30d` 统计详情仪表盘。 | [中文文档](./plugins/usage-monitor/README.zh-CN.md) · [English](./plugins/usage-monitor/README.md) |

---

## `office-opener` 工作原理

Antigravity 内置的文件预览器面向代码、纯文本和图片设计，直接点击对话中的 `.docx`、`.pdf`、`.pptx` `file://` 链接无法预览二进制文档。`office-opener` 通过内嵌可点击的 MCP App 卡片与本地 MCP 服务桥接本机办公软件：

```mermaid
flowchart LR
    User["点击对话中的文档链接\n(.docx / .pdf / .pptx / .xlsx)"] --> Card["对话内嵌 MCP App 卡片\n(present_documents)"]
    Card -->|JSON-RPC tools/call| Server["本地 MCP Server\n(office-opener)"]
    Server -->|"macOS: /usr/bin/open -b\nWindows: spawn(exe) / cmd start\nLinux: wps / libreoffice / xdg-open"| Native["WPS Office / Microsoft Office / 系统默认应用"]
```

---

## 快速开始

> **环境要求：** 本机需安装 [Node.js](https://nodejs.org/) **>= 18**。

### 方式一：让大模型 / Antigravity 自动安装（最省心）

直接将下面这段提示词复制发给 **Antigravity**（或任意具备终端执行能力的 AI 编程助手）：

```text
请帮我从 https://github.com/DLA94/antigravity-plugins 安装 `office-opener` 插件：
1. 检查本机是否已安装 Node.js >= 18。
2. 从 GitHub Releases 下载最新的 `office-opener-v*.zip`（或浅克隆 https://github.com/DLA94/antigravity-plugins.git 到临时目录）。
3. 根据当前系统执行 `install.sh`（macOS/Linux）或 `powershell -ExecutionPolicy Bypass -File .\install.ps1`（Windows）完成全局安装，并清理临时目录。
4. 检查 `~/.gemini/config/plugins/office-opener`（Windows 为 `%USERPROFILE%\.gemini\config\plugins\office-opener`）下文件是否完整并向我汇报结果。
```

### 方式二：下载 Release 压缩包一键安装

1. 前往 [Releases](https://github.com/DLA94/antigravity-plugins/releases) 下载 `office-opener-v1.0.0.zip`（或 `.tar.gz`）。
2. 解压后进入 `office-opener` 目录执行安装脚本：

- **macOS / Linux：**
  ```bash
  chmod +x install.sh && ./install.sh
  ```
- **Windows (PowerShell)：**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  ```

### 方式三：使用 Antigravity CLI (`agy`) 安装

```bash
git clone https://github.com/DLA94/antigravity-plugins.git
agy plugin install ./antigravity-plugins/plugins/office-opener
```

### 方式四：手动复制到全局插件目录

将 `plugins/office-opener/` 整个目录复制到 Antigravity 的全局插件目录：

- **macOS / Linux：** `~/.gemini/config/plugins/office-opener/`
- **Windows：** `%USERPROFILE%\.gemini\config\plugins\office-opener\`

### 方式五：团队项目共享

将 `plugins/office-opener/` 放入项目仓库的 `.agents/plugins/office-opener/` 并提交到 Git，团队成员克隆仓库后即可自动生效。

---

## 仓库目录结构

```text
antigravity-plugins/
├── .github/workflows/ci.yml        # GitHub Actions CI（Ubuntu + macOS 自动构建、打包与测试）
├── .gitignore
├── LICENSE                         # MIT 开源协议
├── README.md                       # 英文主文档
├── README.zh-CN.md                 # 简体中文文档
├── CHANGELOG.md                    # 英文更新日志
├── CHANGELOG.zh-CN.md              # 简体中文更新日志
└── plugins/
    ├── office-opener/              # 可直装插件目录 + 完整源码
    │   ├── plugin.json             # Antigravity 插件清单
    │   ├── mcp_config.json         # 跨平台 MCP 服务配置
    │   ├── dist/                   # 预构建单文件产物（server.cjs + 自包含 app.html）
    │   ├── rules/AGENTS.md         # 自动激活的文档展示规则
    │   ├── assets/logo.svg         # 插件图标
    │   ├── bin/start.sh            # macOS/Linux 桌面端 Node 路径自动探测脚本
    │   ├── install.sh / .ps1       # 跨平台一键安装与卸载脚本
    │   ├── scripts/                # 构建、打包、安装与 MCP 集成测试脚本
    │   └── src/                    # TypeScript MCP Server 与 MCP App UI 源码
    └── usage-monitor/              # macOS 原生悬浮监控插件
        ├── plugin.json             # Antigravity 插件清单
        ├── mcp_config.json         # MCP 服务配置（零右侧栏入口）
        ├── dist/                   # 预构建 server.cjs + macOS usage-hud 二进制
        ├── assets/logo.svg         # 插件图标
        ├── bin/start.sh            # macOS/Linux 桌面端 Node 路径自动探测脚本
        ├── install.sh / uninstall.sh # 一键安装与卸载脚本
        ├── scripts/                # 构建、打包、安装与 MCP 集成测试脚本
        └── src/                    # TypeScript 数据引擎 + Swift 原生悬浮窗源码
```

---

## 本地开发与打包

```bash
cd plugins/office-opener # 或 plugins/usage-monitor
npm ci
npm run typecheck   # TypeScript 类型检查
npm run package     # 重新构建 dist/ 并生成纯净的 release zip/tar.gz 与 SHA256SUMS.txt
npm test            # 运行 Stdio MCP 协议、打包纯净度与安装卸载闭环测试
```

---

## 更新日志与开源协议

- 完整版本变更记录见 [CHANGELOG.zh-CN.md](./CHANGELOG.zh-CN.md)（[English](./CHANGELOG.md)）。
- 本项目基于 [MIT License](./LICENSE) 开源。
