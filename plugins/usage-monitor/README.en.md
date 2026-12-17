<div align="center">

<img src="./assets/logo.svg" alt="Usage Monitor Logo" width="72" height="72" />

# Usage Monitor

**macOS Native Floating HUD & Telemetry Dashboard for Google Antigravity**

[![Platform: macOS](https://img.shields.io/badge/Platform-macOS-000000.svg?logo=apple)](./README.en.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![Permissions](https://img.shields.io/badge/Permissions-Zero%20Accessibility%20%7C%20Zero%20Screen%20Recording-blue.svg)](#architecture)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[简体中文](./README.md) | English | [← Back to Antigravity Plugins](../../README.en.md)

[Screenshots](#-screenshots) • [Highlights](#-highlights) • [Configuration](#-configuration-reference) • [Installation](#-installation) • [FAQ](#-faq)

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

## ✨ Highlights

- **Zero UI Clutter**: Registers zero right-sidebar (`aux_pane` / `global`) entrypoints and adds zero macOS menu-bar icons—automatically appearing and hiding with Antigravity.
- **Context & Dual-Model Quotas at a Glance**: Anchored inside the left sidebar bottom (`242×258` default), displaying active model, live session context bar with compaction marker, separate **Gemini / Claude** `5h` & `weekly` quotas, and today's tokens & cache hit rate.
- **Edge Reveal & Synchronized Auto-Hide**: Hover near the screen or window left edge to reveal; leaving all open panels for the configured delay (`3s` default) automatically closes the Stats Dashboard, Settings Panel, and floating HUD together.
- **Dedicated Popup Settings & Unified Visuals**: Click `⚙` to toggle all 8 HUD display items, adjust hide delay (`3s/5s/10s/30s`), resize width (`200–280 px`), and tune shared background opacity (`20%–100%`) across both panels simultaneously.
- **Native Performance & Zero Permissions**: Built with Swift + AppKit and `CGWindowListCopyWindowInfo`, requiring **no Accessibility or Screen Recording permissions**.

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

### Method 1: Ask Antigravity / AI Agent to Install (Recommended)

Paste the prompt below into **Antigravity** (or any AI coding assistant with terminal access):

```text
Please install the `usage-monitor` plugin from https://github.com/DLA94/antigravity-plugins:
1. Verify this machine is running macOS with Node.js >= 18.
2. Shallow-clone https://github.com/DLA94/antigravity-plugins.git to a temp directory and enter `plugins/usage-monitor`.
3. Run `chmod +x install.sh && ./install.sh`, then clean up temporary files.
4. Verify `~/.gemini/config/plugins/usage-monitor` (including `dist/usage-hud`), check `agy` CLI login status, and report the result.
```

### Method 2: One-Click Installer Script

```bash
chmod +x install.sh && ./install.sh
# Or install only for a specific project workspace:
./install.sh --workspace /path/to/your/project
```

### Method 3: Antigravity CLI (`agy`)

```bash
agy plugin install .
```

### Uninstall

```bash
chmod +x uninstall.sh && ./uninstall.sh
```

---

## ❓ FAQ

> [!TIP]
> Common questions and quick troubleshooting steps:

**1. Official quota shows "Not connected" or "Not logged in"**  
Run `agy` once in Terminal to complete Google sign-in. Local session context and daily token usage still work offline and update live.

**2. How do I reveal the HUD after it auto-hides?**  
Move your cursor to the **left edge of the screen** or **left edge of the Antigravity window** to slide it back out. You can also disable auto-hide inside the `⚙` Settings Panel.

**3. Why doesn't the context bar change immediately when switching to an idle chat?**  
The HUD tracks **actively running** conversations and holds the last active session when all conversations are idle to prevent flickering or resetting to empty.

**4. Does this require macOS Accessibility or Screen Recording permissions?**  
**No.** It only uses `CGWindowListCopyWindowInfo` to read window bounds—no screen pixels or input events are captured.

---

## 📄 License

[MIT](./LICENSE)
