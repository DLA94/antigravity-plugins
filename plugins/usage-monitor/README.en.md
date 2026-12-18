<div align="center">

<img src="./assets/logo.svg" alt="Usage Monitor Logo" width="72" height="72" />

# Usage Monitor

**macOS Native Floating HUD & Telemetry Dashboard for Google Antigravity**

[![Platform: macOS](https://img.shields.io/badge/Platform-macOS-000000.svg?logo=apple)](./README.en.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![Permissions](https://img.shields.io/badge/Permissions-Zero%20Accessibility%20%7C%20Zero%20Screen%20Recording-blue.svg)](#architecture)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[简体中文](./README.md) | English | [← Back to Antigravity Plugins](../../README.en.md)

[Screenshots](#-screenshots) • [Highlights](#-highlights) • [Configuration](#-configuration-reference) • [Installation](#-installation) • [FAQ](#-faq) • [Changelog](./CHANGELOG.en.md)

</div>

---

## 🖼 Screenshots

### ☀️ Light Mode

<table>
  <tr>
    <td align="center" valign="top" width="28%">
      <img src="./assets/preview-light-hud.png" alt="Light Mode - Floating HUD" width="100%" />
      <br />
      <sub><b>Floating HUD</b><br />Active model, context bar, Gemini/Claude quotas & daily totals</sub>
    </td>
    <td align="center" valign="top" width="39%">
      <img src="./assets/preview-light-stats.jpg" alt="Light Mode - Usage Stats Dashboard" width="100%" />
      <br />
      <sub><b>Usage Stats Dashboard</b><br />1d / 7d / 14d / 30d KPIs, official quotas & interactive trend chart</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="./assets/preview-light-settings.jpg" alt="Light Mode - Popup Settings" width="100%" />
      <br />
      <sub><b>Popup Settings (⚙)</b><br />8 toggles, theme mode, auto-hide delay, width & opacity</sub>
    </td>
  </tr>
</table>

### 🌙 Dark Mode

<table>
  <tr>
    <td align="center" valign="top" width="28%">
      <img src="./assets/preview-dark-hud.png" alt="Dark Mode - Floating HUD" width="100%" />
      <br />
      <sub><b>Floating HUD</b><br />Matches Antigravity official dark palette (#070708)</sub>
    </td>
    <td align="center" valign="top" width="39%">
      <img src="./assets/preview-dark-stats.jpg" alt="Dark Mode - Usage Stats Dashboard" width="100%" />
      <br />
      <sub><b>Usage Stats Dashboard</b><br />High-contrast flat cards, trend chart & per-model timeline</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="./assets/preview-dark-settings.jpg" alt="Dark Mode - Popup Settings" width="100%" />
      <br />
      <sub><b>Popup Settings (⚙)</b><br />Live theme switching & synchronized card opacity</sub>
    </td>
  </tr>
</table>

---

## ✨ Highlights

- **Zero UI Clutter**: Registers zero right-sidebar (`aux_pane` / `global`) entrypoints and adds zero macOS menu-bar icons—automatically appearing and hiding with Antigravity.
- **Context & Dual-Model Quotas at a Glance**: Anchored inside the left sidebar bottom (`242×258` default), displaying active model, live session context bar with compaction marker, separate **Gemini / Claude** `5h` & `weekly` quotas, and today's tokens & cache hit rate.
- **Edge Reveal & Synchronized Auto-Hide**: Hover near the screen or window left edge to reveal; leaving all open panels for the configured delay (`3s` default) automatically closes the Stats Dashboard, Settings Panel, and floating HUD together.
- **Official Solid Themes & Antigravity Sync**: Uses flat sRGB palettes matching Antigravity's official Dark/Light themes, with 4 selectable modes: `Match Antigravity` (default), `Light`, `Dark`, and `System`.
- **Dedicated Popup Settings & Unified Visuals**: Click `⚙` to toggle all 8 HUD display items, adjust hide delay (`3s/5s/10s/30s`), resize width (`200–280 px`), and tune shared background opacity (`50%–100%`) across the HUD, Dashboard, Settings Panel, and all inner cards simultaneously.
- **Per-Model Timeline, Hover Cross-Filtering & Base-Model Aggregation**: Supports `1d / 7d / 14d / 30d` ranges; hovering a model legend row cross-filters both the Token Trend and Model Timeline charts in real time; automatically merges thinking-effort (`high`, `medium`, etc.) and `tiered` variants under each base model.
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
| **Behavior** | `panelTheme` | `antigravity` | Theme mode: `antigravity`, `light`, `dark`, or `system` |
| **Behavior** | `hudWidth` | `242 px` | Slider from `200` to `280 px` |
| **Behavior** | `panelBgOpacity` | `85%` | Slider from `50%` to `100%` (shared across HUD, Dashboard, and all inner cards) |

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
