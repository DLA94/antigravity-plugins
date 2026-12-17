<div align="center">

<img src="./assets/logo.svg" alt="Usage Monitor Logo" width="72" height="72" />

# Usage Monitor

**面向 Google Antigravity (macOS) 的原生毛玻璃悬浮监控面板与统计仪表盘**

[![Platform: macOS](https://img.shields.io/badge/Platform-macOS-000000.svg?logo=apple)](./README.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![Permissions](https://img.shields.io/badge/Permissions-Zero%20Accessibility%20%7C%20Zero%20Screen%20Recording-blue.svg)](#工作原理)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

简体中文 | [English](./README.en.md) | [← 返回仓库首页](../../README.md)

[界面预览](#-界面预览) • [核心特性](#-核心特性) • [配置项一览](#-配置项一览) • [安装方式](#-安装方式) • [常见问题](#-常见问题)

</div>

---

## 🖼 界面预览

<div align="center">
  <img src="./assets/preview-overview.png" alt="Usage Monitor 总体界面预览" width="900" />
  <p><sub>总览：贴靠 Antigravity 左侧边栏底部的悬浮 HUD、紧邻右侧的 Usage 统计详情仪表盘，以及独立弹出式配置面板</sub></p>
</div>

<table>
  <tr>
    <td align="center" width="52%">
      <img src="./assets/preview-hud-settings.png" alt="悬浮 HUD 与配置面板" width="100%" />
      <br />
      <sub><b>悬浮面板 + 独立配置弹窗（⚙）</b><br />支持 8 项内容开关、自动隐藏延迟、宽度与统一透明度调节</sub>
    </td>
    <td align="center" width="48%">
      <img src="./assets/preview-stats-dashboard.png" alt="Usage 统计详情仪表盘" width="100%" />
      <br />
      <sub><b>1d / 7d / 30d Usage 统计详情页</b><br />2×2 核心 KPI、官方配额、交互式趋势图与模型分布</sub>
    </td>
  </tr>
</table>

---

## ✨ 核心特性

- **零界面侵占**：不在 Antigravity 右侧边栏注册任何 `aux_pane` / `global` 入口，也不占用 macOS 顶部菜单栏图标。
- **固定左侧边栏悬浮 HUD**：默认 `242×258`（宽度支持 `200–280 px` 自定义），始终保持在左侧边栏以内：
  - **实时模型与运行态**：自动跟随当前运行中的会话（空闲时保留最近会话）。
  - **会话上下文进度条**：实时计算已用上下文与模型上限百分比，附带压缩阈值刻度线。
  - **双模型官方配额**：通过 `agy usage --json` 区分展示 **Gemini** 与 **Claude** 的 `5h` / `周` 剩余配额与重置倒计时。
  - **今日用量与缓存**：展示今日总 Token、调用次数与缓存命中率。
- **边缘呼出 & 全联动自动隐藏**：鼠标移至屏幕或窗口左侧边缘自动滑出；鼠标移出所有面板区域超过设定延迟（默认 `3` 秒）后，自动关闭 Usage 详情页与配置页并隐藏悬浮面板。
- **独立弹出式配置面板（`⚙`）**：点击悬浮面板或统计详情页上的 `⚙` 按钮即可弹出配置界面，实时预览并持久化至 `state.json`。
- **原生 `1d / 7d / 30d` 统计仪表盘**：点击悬浮面板在其紧邻右侧弹出，提供 2×2 KPI 卡片、官方配额状态卡片、支持鼠标悬停提示的 CoreGraphics 堆叠趋势图、Top 6 模型分布及当前会话上下文卡片。

---

## 🎨 进度条视觉渐变规范

| 指标类型 | 0% | 50% | 100% | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **会话上下文占用** | 🟢 绿色 (`#10B981`) | 🟡 黄色 (`#F5BE0B`) | 🔴 暗红 (`#991B1B`) | 占用越高越警示，并绘制压缩线刻度 |
| **官方配额剩余** | 🔴 暗红 (`#991B1B`) | 🟡 黄色 (`#F5BE0B`) | 🟢 绿色 (`#10B981`) | 剩余越多越充裕，中间值平滑线性过渡 |

---

## ⚙️ 配置项一览

所有配置项均可在点击 `⚙` 弹出的配置界面中实时调整并自动保存：

| 分类 | 配置项 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| **显示内容** | `当前会话上下文` (`showContext`) | `开启` | 显示上下文已用 / 上限、百分比与压缩线 |
| **显示内容** | `Gemini 模型配额` (`showGeminiQuota`) | `开启` | 显示 Gemini 模型的配额区块 |
| **显示内容** | `Claude 模型配额` (`showClaudeQuota`) | `开启` | 显示 Claude 模型的配额区块 |
| **显示内容** | `5h 配额进度条` (`show5hQuota`) | `开启` | 控制 5 小时窗口配额行显示 |
| **显示内容** | `周配额进度条` (`showWeeklyQuota`) | `开启` | 控制每周窗口配额行显示 |
| **显示内容** | `配额重置倒计时` (`showResetTime`) | `开启` | 是否在百分比右侧显示重置剩余时间 |
| **显示内容** | `今日用量与调用次数` (`showTodayUsage`) | `开启` | 显示今日总 Token 与模型调用次数 |
| **显示内容** | `缓存命中率` (`showTodayCache`) | `开启` | 显示今日缓存命中率与命中 Token 量 |
| **交互与尺寸** | `鼠标移开自动隐藏` (`autoHideEnabled`) | `开启` | 开启后离开面板区域自动收起全部面板 |
| **交互与尺寸** | `隐藏延迟` (`autoHideDelaySec`) | `3 秒` | 可选 `3 秒` / `5 秒` / `10 秒` / `30 秒` |
| **交互与尺寸** | `面板宽度` (`hudWidth`) | `242 px` | 滑块调节 `200–280 px`，拖动即时生效 |
| **交互与尺寸** | `背景不透明度` (`panelBgOpacity`) | `85%` | 滑块调节 `20%–100%`，悬浮面板与详情页同步 |

---

## 🔧 工作原理

```mermaid
flowchart LR
    T["Antigravity 本地会话日志\n(transcript.jsonl)"] --> S["Node MCP Engine\n(server.cjs)"]
    A["官方 CLI\n(agy usage --json)"] --> S
    S <-->|"JSON Lines (stdin/stdout)"| H["原生 Swift HUD\n(dist/usage-hud)"]
    W["CGWindowListCopyWindowInfo\n(零权限坐标追踪)"] --> H
    H --> UI1["左下角悬浮 HUD"]
    H --> UI2["Usage 统计详情页"]
    H --> UI3["弹出式配置面板 (⚙)"]
```

- **零系统隐私权限**：仅使用 macOS `CGWindowListCopyWindowInfo` 读取 `com.google.antigravity` 窗口位置与激活状态，**无需辅助功能或屏幕录制权限**。

---

## 🚀 安装方式

> **环境要求：** macOS（Apple Silicon / Intel）+ [Node.js](https://nodejs.org/) **>= 18**；如需查看官方 5h/周配额，在终端运行一次 `agy` 完成登录即可。

### 方式一：一键安装脚本（推荐）

```bash
chmod +x install.sh && ./install.sh
```

### 方式二：安装到单个项目工作区

```bash
./install.sh --workspace /path/to/your/project
```

### 方式三：通过 Antigravity CLI (`agy`) 安装

```bash
agy plugin install .
```

### 卸载

```bash
chmod +x uninstall.sh && ./uninstall.sh
```

---

## ❓ 常见问题

<details>
<summary><b>1. 官方配额显示「未连接」或「未登录」怎么办？</b></summary>

在终端中运行一次 `agy` 并完成 Google 账号登录即可。未登录或离线时，插件仍会正常显示当前会话上下文与今日本地 Token 统计，并在配额恢复后自动更新。

</details>

<details>
<summary><b>2. 如何重新呼出已自动隐藏的悬浮面板？</b></summary>

将鼠标移动到屏幕最左侧边缘或 Antigravity 窗口左侧边缘即可立即滑出。也可以在配置面板中关闭「鼠标移开自动隐藏」使其常驻显示。

</details>

---

## 🛠 本地开发与测试

```bash
npm ci
npm run typecheck   # TypeScript 类型检查
npm run package     # 编译 server.cjs + Swift usage-hud 并打包 release/*.zip, *.tar.gz
npm test            # 运行 MCP 协议、零侧边栏入口、Mock 配额与原生二进制测试
```

## 📄 开源协议

[MIT](./LICENSE)
