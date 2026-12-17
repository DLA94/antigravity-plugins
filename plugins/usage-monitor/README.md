# Usage Monitor

[简体中文](./README.zh-CN.md) | English

A **macOS native floating HUD** plugin for **Google Antigravity** (zero right-sidebar clutter, zero menu-bar clutter, zero click-to-open friction):

- **Fixed Bottom-Left Floating HUD**: Anchored inside Antigravity's left sidebar (`242×258` by default, configurable `200–280 px`), showing:
  - Active model & running status indicator
  - Live session context progress bar (`0%` green → `50%` yellow → `100%` dark red gradient + compaction threshold marker) following active conversations
  - Separate **Gemini** & **Claude** `5h` and `weekly` official quotas via `agy usage --json` (`100%` green → `50%` yellow → `0%` dark red gradient + optional reset countdown)
  - Today's local token usage, model call count, and cache hit rate
- **Edge Reveal & Smart Auto-Hide**: Hover near the left edge of the screen or Antigravity window to reveal the HUD; when the mouse leaves all open panels for the configured delay (`3s` by default; `3s / 5s / 10s / 30s`), the Stats Dashboard, Settings Panel, and floating HUD automatically close/hide together.
- **Adjacent `1d / 7d / 30d` Usage Stats Dashboard**: Click the floating HUD to pop out a native dashboard directly to its right with:
  - 2×2 Hero KPI grid (`Total Tokens`, `Cache Hit Rate`, `Model Calls`, `Tool Calls`)
  - Official `agy CLI` quota cards
  - Interactive stacked CoreGraphics token trend chart with hover tooltips (`Cache`, `Uncached`, `Output`)
  - Top 6 model breakdown bars & current session context card
- **Dedicated Popup Settings Panel (`⚙`)**: Click `⚙` on either the floating HUD or the Stats Dashboard to toggle any of the 8 HUD display items, enable/disable auto-hide, adjust hide delay, resize HUD width (`200–280 px`), tune shared background opacity (`20%–100%` applied identically to both HUD and Stats Dashboard), or reset defaults.
- **Zero-Permission Window Tracking**: Tracks `com.google.antigravity` via `CGWindowListCopyWindowInfo` with **zero Screen Recording or Accessibility permissions**.

## Prerequisites

- **macOS** (Apple Silicon or Intel; pre-built `dist/usage-hud` runs out of the box, Command Line Tools required only to recompile Swift sources)
- **Node.js >= 18**
- **Antigravity CLI (`agy`)** (optional, for official 5h/weekly quota): run `agy` once in Terminal to sign in.

## Installation

### Global Install (Recommended)

```bash
chmod +x install.sh && ./install.sh
```

### Workspace Install

```bash
./install.sh --workspace /path/to/your/project
```

### Via Antigravity CLI (`agy`)

```bash
agy plugin install ./plugins/usage-monitor
```

## Uninstallation

```bash
chmod +x uninstall.sh && ./uninstall.sh
```

## Development

```bash
npm install
npm run typecheck
npm run package
npm test
```
