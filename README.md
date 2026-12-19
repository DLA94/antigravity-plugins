<div align="center">

# Antigravity Plugins

**面向 Google Antigravity 的高质量原生增强插件与 MCP Apps 合集。**

[![CI](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/DLA94/antigravity-plugins/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/DLA94/antigravity-plugins?include_prereleases&label=release&color=blue)](https://github.com/DLA94/antigravity-plugins/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)](#插件目录)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)

简体中文 | [English](./README.en.md)

[核心亮点](#-核心亮点) • [插件目录](#-插件目录)

</div>

---

## ✨ 核心亮点

- **原生级体验，零界面负担**：基于 macOS 原生悬浮窗口与 MCP Apps（SEP-1865）构建，不破坏 Antigravity 原有工作流布局。
- **开箱即用，免编译零依赖**：每个插件均内置预构建单文件产物与跨平台安装脚本，无需 `npm install` 即可直接安装运行。
- **安全透明，全链路可审计**：源码完全开源，严格隔离本地权限与系统调用，并通过 GitHub Actions 双平台 CI 与 `SHA256SUMS.txt` 校验。

---

## 📦 插件目录

| 插件 | 版本 | 支持平台 | 核心能力 | 文档与下载 |
| :--- | :--- | :--- | :--- | :--- |
| **[usage-monitor](./plugins/usage-monitor)** | `1.1.2` | `macOS` | 原生悬浮 HUD：贴靠左侧边栏实时展示当前模型、会话上下文（渐变进度条 + 压缩线）、Gemini/Claude 独立 `5h`/周官方配额；支持白色/黑色/跟随系统/与 Antigravity 一致主题、`50%–100%` 全局统一不透明度、边缘呼出与全联动自动隐藏、独立配置弹窗，以及 `1d/7d/14d/30d` 统计仪表盘（含按时间模型分布、悬停双图联动与按基础模型合并统计）。 | [中文文档](./plugins/usage-monitor/README.md) · [English](./plugins/usage-monitor/README.en.md) · [更新日志](./plugins/usage-monitor/CHANGELOG.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.2) |
| **[office-opener](./plugins/office-opener)** | `1.0.0` | `macOS` · `Windows` · `Linux` | 在 Antigravity 对话中将 `.doc`/`.docx`、`.pdf`、`.ppt`/`.pptx`、`.xls`/`.xlsx`、`.wps` 链接渲染为可点击卡片，一键拉起本机 **WPS Office**、**Microsoft Office** 或系统默认应用打开。 | [中文文档](./plugins/office-opener/README.md) · [English](./plugins/office-opener/README.en.md) · [更新日志](./plugins/office-opener/CHANGELOG.md) · [Release](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) |

---

## 📄 更新日志与开源协议

- 各插件独立更新日志：[usage-monitor 更新日志](./plugins/usage-monitor/CHANGELOG.md)（[English](./plugins/usage-monitor/CHANGELOG.en.md)） · [office-opener 更新日志](./plugins/office-opener/CHANGELOG.md)（[English](./plugins/office-opener/CHANGELOG.en.md)）。
- 本项目基于 [MIT License](./LICENSE) 开源。
