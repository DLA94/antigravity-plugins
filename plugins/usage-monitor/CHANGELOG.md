# 更新日志 (Changelog)

简体中文 | [English](./CHANGELOG.en.md) | [← 返回插件文档](./README.md)

本文件记录 **usage-monitor** 插件的所有重要变更。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本 (Semantic Versioning)](https://semver.org/lang/zh-CN/)。

---

## 📋 版本速览

| 版本标签 | 发布日期 | 摘要 |
| :--- | :--- | :--- |
| `[v1.1.2]` | `2026-12-19` | 修复 Usage 统计周期切换阻塞与回弹竞态，减少主题轮询无效重绘 |
| `[v1.1.1]` | `2026-12-19` | 修复 Gemini Helium 上下文上限与配额组识别异常，新增通用 Gemini 兜底规则 |
| `[v1.1.0]` | `2026-12-18` | 官方纯色主题、50%–100% 统一不透明度、14 天统计、按时间模型分布与悬停联动、基础模型合并 |
| `[v1.0.0]` | `2026-12-17` | macOS 原生悬浮 HUD、独立配置弹窗与交互式统计仪表盘首个发行版 |

---

## [v1.1.2] - 2026-12-19

### 🐛 问题修复 (Fixed)
- **修复 Usage 统计周期切换阻塞与回弹**：在 `ls-client.ts` 新增 `getCachedMetadataMap()`，收到 `set_range` / `save_layout` / `reset_layout` 时跳过 LS 网络请求与 `agy` 配额刷新实现毫秒级响应；在 `hud-bridge.ts` 增加单调序号（`snapshotSeq` / `lastSentSeq`）并在异步刷新后重读最新 `selectedRange`，杜绝定时轮询旧快照覆盖新周期数据。
- **客户端防回弹与热区优化**：在 `StatsDrawerPanel.swift` 新增 2 秒 `pendingRange` 在途旧快照保护，并为周期分段控件启用 `.fillEqually` 等宽分布。

### ✨ 优化改进 (Changed)
- **减少主题轮询无效重绘**：在 `main.swift` 缓存 `lastAppliedAppearanceKey`，仅在解析后的主题外观实际变化时刷新面板外观与模型区。

---

## [v1.1.1] - 2026-12-19

### 🐛 问题修复 (Fixed)
- **修复 Gemini Helium 上下文上限识别异常**：新增 `/^gemini-(?:4-)?helium(?:-(.+))?$/i` 精确规则，解决会话日志中无版本号模型 ID `gemini-helium-high` 回退至 `200K` 上下文上限、`quotaFamily: "other"` 及无括号名称 `Gemini Helium High` 的问题，现统一识别为 `Gemini Helium (High)`、`1.00M` 上下文上限与 `gemini` 配额组。
- **补充 Helium 配额分组匹配**：在 `agy-quota.ts` 的 `pickPrimaryGroup` Gemini 匹配条件中加入 `helium` 关键词。

### ✨ 优化改进 (Changed)
- **新增通用 Gemini 兜底规则**：在全部内置 Gemini 规则末尾新增 `/^gemini-(.+)$/i`（`1.00M` / `gemini` 配额组）并适配名称直连空格格式化，避免未来无版本号的 `gemini-<codename>-*` 模型再次回退到 `200K`。

### ✅ 测试验证 (Tests)
- 在 `scripts/test-mcp.mjs` 中新增隔离测试套件 `runHeliumSuite`，覆盖 `gemini-helium-high` 活跃会话识别、`gemini-helium-high`/`medium` 统计合并及未知代号 `gemini-argon-high` 通用兜底。

---

## [v1.1.0] - 2026-12-18

### ✨ 新增与优化 (Added & Changed)
- **官方纯色主题与 Antigravity 同步**：移除磨砂底色，采用与 Antigravity 官方一致的纯平 sRGB 配色（深色 `#070708`、浅色 `#FFFFFF`）；配置面板新增「外观主题 (`panelTheme`)」选项，支持 `与 Antigravity 一致`（默认，自动同步）、`白色`、`黑色` 与 `跟随系统`。
- **全局统一背景不透明度（`50%–100%`）**：将不透明度下限由 `20%` 调整为 `50%`（默认 `85%`），悬浮 HUD、Usage 统计详情页、配置弹窗底板及所有内部卡片同步生效。
- **新增近 14 天统计周期**：Usage 统计详情页与 `usage_hud_control` 工具支持 `1d / 7d / 14d / 30d` 四档周期切换。
- **按时间模型用量分布与悬停双图联动**：模型分布升级为「模型用量分布（按时间）」堆叠柱状图与交互图例列表，鼠标悬停模型图例时，上方「Token 趋势」与下方「模型用量分布（按时间）」双图实时联动过滤高亮。
- **模型用量统一按基础模型归并统计**：自动剥离思考强度（`minimal` / `low` / `medium` / `high` / `xhigh` / `extra-high` / `max`）及 `tiered` / `adaptive` / `thinking` 等叠加后缀（如 `gemini-4-neon-high` 与 `gemini-4-neon-medium` 合并为 `Gemini 4 Neon`，`gemini-4-hydrogen-tiered-medium` 合并为 `Gemini 4 Hydrogen`），同时保留悬浮面板当前会话模型的完整强度显示。

### 🐛 问题修复 (Fixed)
- 修复 macOS 14+ 下 `HairlineDividerView` 绘制溢出导致面板界面内容丢失的问题。
- 修复调整背景不透明度时 Usage 统计详情页与配置面板内部部分卡片未同步生效的问题。
- 修复深色主题下模型图例文字显示为黑色难以辨认的问题。
- 修复鼠标悬停模型图例触发长标题联动时 Usage 统计详情页宽度被撑大的问题。
- 修复 `claude-(opus|sonnet)-(5|4-6)` 型号命名规则缺失捕获组导致显示为笼统 `Claude` 的问题。

---

## [v1.0.0] - 2026-12-17

**usage-monitor** 在 `DLA94/antigravity-plugins` 仓库中的首个发行版本。

### ✨ 新增功能 (Added)
- **左下角可配置悬浮面板**：固定贴靠 Antigravity 左侧边栏底部（默认 `242×258`，支持 `200–280 px` 宽度调整），实时显示当前模型、会话上下文进度条（`0%` 绿 → `50%` 黄 → `100%` 暗红渐变 + 压缩阈值刻度线）、**Gemini** 与 **Claude** 独立 `5h`/周官方配额（`100%` 绿 → `50%` 黄 → `0%` 暗红渐变 + 可选重置倒计时）以及今日总用量、调用次数与缓存命中率。
- **边缘呼出与全联动自动隐藏**：鼠标移至屏幕或窗口左侧边缘自动滑出面板；离开所有面板区域超过设定延迟（默认 `3` 秒，可选 `3s / 5s / 10s / 30s`）后自动关闭 Usage 详情页与配置页并收起悬浮面板。
- **悬浮窗右侧 `1d / 7d / 30d` Usage 统计详情页**：点击悬浮面板在其紧邻右侧弹出原生统计仪表盘，包含 2×2 核心 KPI 卡片、官方配额卡片、支持鼠标悬停胶囊提示的 CoreGraphics 堆叠趋势图、Top 6 模型分布及当前会话上下文卡片，零右侧边栏与系统菜单栏入口。
- **独立弹出式配置面板（`⚙`）**：支持 8 项悬浮显示内容开关、自动隐藏与延迟配置、面板宽度滑块、悬浮与详情页统一背景不透明度调节以及恢复默认（持久化至 `state.json`）。
- **运行态会话追踪**：严格跟随正在运行的会话，无运行中会话时保持显示上一个。

[v1.1.2]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.2
[v1.1.1]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.1
[v1.1.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.1.0
[v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0
