<div align="center">

<img src="./assets/logo.svg" alt="Usage Monitor Logo" width="72" height="72" />

# Usage Monitor

**macOS Native Floating HUD & Telemetry Dashboard for Google Antigravity**

[![Platform: macOS](https://img.shields.io/badge/Platform-macOS-000000.svg?logo=apple)](./README.en.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![Permissions](https://img.shields.io/badge/Permissions-Zero%20Accessibility%20%7C%20Zero%20Screen%20Recording-blue.svg)](#architecture)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[简体中文](./README.md) | English | [← Back to Antigravity Plugins](../../README.md)

[Screenshots](#-screenshots) • [Features](#-features) • [Configuration](#-configuration-reference) • [Installation](#-installation) • [FAQ](#-faq)

</div>

---

## 🖼 Screenshots

<div align="center">
  <img src="./assets/preview-overview.png" alt="Usage Monitor Overview" width="900" />
  <p><sub>Overview: Bottom-left floating HUD inside Antigravity's left sidebar, adjacent 1d/7d/30d Stats Dashboard, and popup Settings Panel</sub></p>
</div>

<table>
  <tr>
    <td align="center" width="52%">
      <img src="./assets/preview-hud-settings.png" alt="Floating HUD and Settings Panel" width="100%" />
      <br />
      <sub><b>Floating HUD + Popup Settings (⚙)</b><br />8 display toggles, auto-hide delay, HUD width, and shared background opacity</sub>
    </td>
    <td align="center" width="48%">
      <img src="./assets/preview-stats-dashboard.png" alt="Usage Stats Dashboard" width="100%" />
      <br />
      <sub><b>1d / 7d / 30d Usage Stats Dashboard</b><br />2×2 KPI tiles, official quotas, interactive trend chart, and model breakdown</sub>
    </td>
  </tr>
</table>

---

## ✨ Features

- **Zero UI Clutter**: Registers zero Antigravity right-sidebar (`aux_pane` / `global`) entrypoints and creates zero macOS menu-bar items.
- **Configurable Bottom-Left Floating HUD**: Anchored inside Antigravity's left sidebar (`242×258` default, `200–280 px` resizable):
  - **Active Model & Run State**: Automatically follows currently running conversations and holds the last active session when idle.
  - **Session Context Bar**: Displays used context vs. model limit with a compaction threshold marker.
  - **Separate Official Quotas**: Displays **Gemini** and **Claude** `5h` & `weekly` quotas via `agy usage --json` with optional reset countdowns.
  - **Today's Summary**: Total tokens, model calls, and cache hit rate.
- **Edge Reveal & Synchronized Auto-Hide**: Hover near the screen or window left edge to reveal; when the mouse leaves all open panels for the configured delay (`3s` default), the Stats Dashboard, Settings Panel, and floating HUD close/hide together.
- **Dedicated Popup Settings Panel (`⚙`)**: Click `⚙` on either the HUD or Stats Dashboard to customize every display item, auto-hide behavior, width, and shared background opacity (`20%–100%`) with instant live preview.
- **Adjacent `1d / 7d / 30d` Stats Dashboard**: Click the HUD to pop out a native dashboard right beside it featuring a 2×2 Hero KPI grid, official quota cards, hover-tooltip CoreGraphics stacked trend chart, Top 6 model breakdown bars, and current session context card.

---

## 🎨 Progress Bar Gradient Spec

| Metric | 0% | 50% | 100% | Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Session Context Usage** | 🟢 Green (`#10B981`) | 🟡 Yellow (`#F5BE0B`) | 🔴 Dark Red (`#991B1B`) | Smooth interpolation + compaction tick mark |
| **Official Quota Remaining** | 🔴 Dark Red (`#991B1B`) | 🟡 Yellow (`#F5BE0B`) | 🟢 Green (`#10B981`) | Smooth interpolation from empty to full |

---

## ⚙️ Configuration Reference

All settings are accessible via the popup `⚙` Settings Panel and persisted to `state.json`:

| Group | Option | Default | Description |
| :--- | :--- | :--- | :--- |
| **Display** | `showContext` | `true` | Show live session context bar & compaction marker |
| **Display** | `showGeminiQuota` | `true` | Show Gemini quota section |
| **Display** | `showClaudeQuota` | `true` | Show Claude quota section |
| **Display** | `show5hQuota` | `true` | Show 5-hour rolling quota rows |
| **Display** | `showWeeklyQuota` | `true` | Show weekly quota rows |
| **Display** | `showResetTime` | `true` | Show reset countdown hint on quota rows |
| **Display** | `showTodayUsage` | `true` | Show today's total tokens & call count |
| **Display** | `showTodayCache` | `true` | Show today's cache hit rate & cache-read tokens |
| **Behavior** | `autoHideEnabled` | `true` | Auto-hide all panels after leaving hover area |
| **Behavior** | `autoHideDelaySec` | `3s` | Choose `3s`, `5s`, `10s`, or `30s` |
| **Behavior** | `hudWidth` | `242 px` | Slider from `200` to `280 px` |
| **Behavior** | `panelBgOpacity` | `85%` | Slider from `20%` to `100%` (shared by HUD & Dashboard) |

---

## 🔧 Architecture

```mermaid
flowchart LR
    T["Antigravity Transcripts\n(transcript.jsonl)"] --> S["Node MCP Engine\n(server.cjs)"]
    A["Antigravity CLI\n(agy usage --json)"] --> S
    S <-->|"JSON Lines (stdin/stdout)"| H["Native Swift HUD\n(dist/usage-hud)"]
    W["CGWindowListCopyWindowInfo\n(Zero Permissions)"] --> H
    H --> UI1["Bottom-Left Floating HUD"]
    H --> UI2["Adjacent Stats Dashboard"]
    H --> UI3["Popup Settings Panel (⚙)"]
```

---

## 🚀 Installation

> **Prerequisites:** macOS (Apple Silicon or Intel) + [Node.js](https://nodejs.org/) **>= 18**. Run `agy` once in Terminal to sign in for official quotas.

### Global Install (Recommended)

```bash
chmod +x install.sh && ./install.sh
```

### Workspace Install

```bash
./install.sh --workspace /path/to/your/project
```

### Antigravity CLI (`agy`)

```bash
agy plugin install .
```

### Uninstall

```bash
chmod +x uninstall.sh && ./uninstall.sh
```

---

## ❓ FAQ

<details>
<summary><b>1. Official quota shows "Not connected" or "Not logged in"</b></summary>

Run `agy` once in Terminal to complete Google sign-in. Local session context and daily token usage still work offline and update live.

</details>

<details>
<summary><b>2. How do I reveal the HUD after it auto-hides?</b></summary>

Move your cursor to the left edge of the screen or Antigravity window. You can also disable auto-hide inside the `⚙` Settings Panel.

</details>

---

## 🛠 Development

```bash
npm ci
npm run typecheck
npm run package
npm test
```

## 📄 License

[MIT](./LICENSE)
