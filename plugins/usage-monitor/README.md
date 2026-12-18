<div align="center">

<img src="./assets/logo.svg" alt="Usage Monitor Logo" width="72" height="72" />

# Usage Monitor

**面向 Google Antigravity (macOS) 的原生悬浮监控面板与统计仪表盘**

[![Platform: macOS](https://img.shields.io/badge/Platform-macOS-000000.svg?logo=apple)](./README.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![Permissions](https://img.shields.io/badge/Permissions-Zero%20Accessibility%20%7C%20Zero%20Screen%20Recording-blue.svg)](#工作原理)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

简体中文 | [English](./README.en.md) | [← 返回仓库首页](../../README.md)

[界面预览](#-界面预览) • [核心特性](#-核心特性) • [配置项一览](#-配置项一览) • [安装方式](#-安装方式) • [常见问题](#-常见问题) • [更新日志](./CHANGELOG.md)

</div>

---

## 🖼 界面预览

### ☀️ 浅色主题（Light Mode）

<table>
  <tr>
    <td align="center" valign="top" width="28%">
      <img src="./assets/preview-light-hud.png" alt="浅色主题 - 悬浮面板" width="100%" />
      <br />
      <sub><b>悬浮面板（HUD）</b><br />当前模型、上下文占比、Gemini/Claude 双配额与今日汇总</sub>
    </td>
    <td align="center" valign="top" width="39%">
      <img src="./assets/preview-light-stats.jpg" alt="浅色主题 - Usage 统计详情页" width="100%" />
      <br />
      <sub><b>Usage 统计详情页</b><br />1d / 7d / 14d / 30d 核心 KPI、官方配额与互动趋势图</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="./assets/preview-light-settings.jpg" alt="浅色主题 - 悬浮面板配置" width="100%" />
      <br />
      <sub><b>悬浮面板配置（⚙）</b><br />8 项开关、主题模式、延迟、宽度与不透明度</sub>
    </td>
  </tr>
</table>

### 🌙 深色主题（Dark Mode）

<table>
  <tr>
    <td align="center" valign="top" width="28%">
      <img src="./assets/preview-dark-hud.png" alt="深色主题 - 悬浮面板" width="100%" />
      <br />
      <sub><b>悬浮面板（HUD）</b><br />与 Antigravity 深色配色一致（#070708）</sub>
    </td>
    <td align="center" valign="top" width="39%">
      <img src="./assets/preview-dark-stats.jpg" alt="深色主题 - Usage 统计详情页" width="100%" />
      <br />
      <sub><b>Usage 统计详情页</b><br />高对比纯色卡片、交互趋势图与按时间模型分布</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="./assets/preview-dark-settings.jpg" alt="深色主题 - 悬浮面板配置" width="100%" />
      <br />
      <sub><b>悬浮面板配置（⚙）</b><br />实时切换主题与全卡片同步背景不透明度</sub>
    </td>
  </tr>
</table>

---

## ✨ 核心特性

- **零界面侵占，极致克制**：不在 Antigravity 右侧边栏注册任何面板入口，也不占用 macOS 顶部系统菜单栏图标，随应用自动跟随显隐。
- **上下文与双模型配额一屏掌握**：固定贴靠左侧边栏底部（宽度不越界），同步呈现当前会话模型、实时上下文占比（含压缩线刻度）、**Gemini / Claude** 独立 `5h`/周官方配额与重置倒计时，以及今日 Token 消耗与缓存命中率。
- **边缘呼出，全联动自动隐藏**：鼠标移至屏幕或窗口左侧边缘即刻滑出；移开所有面板区域超过设定延迟（默认 `3` 秒）后，自动关闭 Usage 详情页与配置页并收起悬浮面板，互不干扰编码视野。
- **官方纯色主题与 Antigravity 同步**：采用与 Antigravity 官方一致的纯平 sRGB 配色，支持在配置面板切换「与 Antigravity 一致」「白色」「黑色」「跟随系统」4 种主题模式。
- **独立配置弹窗与视觉统一**：点击 `⚙` 即可实时开关任意 8 项显示内容、调整延迟（`3s/5s/10s/30s`）、微调面板宽度（`200–280 px`），并支持悬浮窗、详情页与配置页所有卡片**统一背景不透明度（`50%–100%`）**调节。
- **按时间模型分布、悬停双图联动与统一归并统计**：支持 `1d / 7d / 14d / 30d` 统计周期；鼠标悬停在模型图例上时，「Token 趋势」与「模型用量分布（按时间）」双图实时联动高亮过滤；统计自动剥离思考强度（`high`/`medium` 等）与 `tiered` 后缀，统一按基础模型合并计算。
- **原生高性能 & 零隐私权限**：采用 Swift + AppKit 原生渲染，通过 `CGWindowListCopyWindowInfo` 追踪窗口坐标，**无需辅助功能或屏幕录制权限**。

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
| **交互与尺寸** | `外观主题` (`panelTheme`) | `与 Antigravity 一致` | 可选 `与 Antigravity 一致` / `白色` / `黑色` / `跟随系统` |
| **交互与尺寸** | `面板宽度` (`hudWidth`) | `242 px` | 滑块调节 `200–280 px`，拖动即时生效 |
| **交互与尺寸** | `背景不透明度` (`panelBgOpacity`) | `85%` | 滑块调节 `50%–100%`，悬浮面板、详情页与配置页所有卡片同步 |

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

---

## 🚀 安装方式

> **环境要求：** macOS（Apple Silicon / Intel）+ [Node.js](https://nodejs.org/) **>= 18**；如需查看官方 5h/周配额，在终端运行一次 `agy` 完成登录即可。

### 方式一：让 Antigravity / 大模型自动安装（推荐）

直接复制下方提示词发给 **Antigravity**（或任意具备终端执行能力的 AI 助手）：

```text
请帮我从 https://github.com/DLA94/antigravity-plugins 安装 `usage-monitor` 插件：
1. 检查当前系统为 macOS，且已安装 Node.js >= 18。
2. 浅克隆 https://github.com/DLA94/antigravity-plugins.git 到临时目录，进入 `plugins/usage-monitor`。
3. 执行 `chmod +x install.sh && ./install.sh` 完成全局安装，并清理临时目录。
4. 验证 `~/.gemini/config/plugins/usage-monitor` 下的文件与 `dist/usage-hud` 是否完整，检查 `agy` CLI 登录状态并向我汇报结果。
```

### 方式二：一键安装脚本

```bash
chmod +x install.sh && ./install.sh
# 如需仅安装到单个项目工作区：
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

> [!TIP]
> 以下为高频使用问题解答，直接对照排查即可。

**1. 官方配额显示「未连接」或「未登录」怎么办？**  
请在终端中运行一次 `agy` 并完成 Google 账号登录。未登录或离线时，插件仍会正常显示当前会话上下文与今日本地 Token 统计，并在配额恢复后自动更新。

**2. 悬浮面板自动隐藏后，如何重新呼出？**  
将鼠标移动到**屏幕最左侧边缘**或 **Antigravity 窗口左侧边缘**即可立即滑出。如果希望常驻显示，可点击面板上的 `⚙` 按钮，在配置界面中关闭「鼠标移开自动隐藏」。

**3. 切换对话后，上下文进度条为什么有时不变？**  
插件仅追踪**当前正在运行**的会话；当所有会话都处于空闲状态时，会保持显示最近一次活跃的会话，避免界面闪烁或清零。

**4. 是否需要授予 macOS「辅助功能」或「屏幕录制」权限？**  
**不需要。** 插件仅通过 `CGWindowListCopyWindowInfo` 读取 Antigravity 窗口位置，不读取屏幕像素也不拦截键盘鼠标事件。

---

## 📄 开源协议

[MIT](./LICENSE)
