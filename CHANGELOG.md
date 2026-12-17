# 更新日志 (Changelog)

简体中文 | [English](./CHANGELOG.en.md)

本文件记录 `antigravity-plugins` 仓库中各插件的所有重要变更。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本 (Semantic Versioning)](https://semver.org/lang/zh-CN/)。

---

## 📋 版本速览

| 版本标签 | 发布日期 | 插件 | 摘要 |
| :--- | :--- | :--- | :--- |
| `[usage-monitor-v1.0.0]` | `2026-12-17` | `usage-monitor` | macOS 原生悬浮 HUD、独立配置弹窗与交互式统计仪表盘首个发行版 |
| `[office-opener-v1.0.0]` | `2026-12-17` | `office-opener` | 跨平台 Office / PDF 一键直开 MCP App 插件首个发行版 |

---

## [Unreleased]

- 后续新增 Antigravity 插件与功能迭代预留区。

---

## [usage-monitor-v1.0.0] - 2026-12-17

**usage-monitor** 在 `DLA94/antigravity-plugins` 仓库中的首个发行版本。

### ✨ 新增功能 (Added)
- **左下角可配置悬浮面板**：固定贴靠 Antigravity 左侧边栏底部（默认 `242×258`，支持 `200–280 px` 宽度调整），实时显示当前模型、会话上下文进度条（`0%` 绿 → `50%` 黄 → `100%` 暗红渐变 + 压缩阈值刻度线）、**Gemini** 与 **Claude** 独立 `5h`/周官方配额（`100%` 绿 → `50%` 黄 → `0%` 暗红渐变 + 可选重置倒计时）以及今日总用量、调用次数与缓存命中率。
- **边缘呼出与全联动自动隐藏**：鼠标移至屏幕或窗口左侧边缘自动滑出面板；离开所有面板区域超过设定延迟（默认 `3` 秒，可选 `3s / 5s / 10s / 30s`）后自动关闭 Usage 详情页与配置页并收起悬浮面板。
- **悬浮窗右侧 `1d / 7d / 30d` Usage 统计详情页**：点击悬浮面板在其紧邻右侧弹出原生统计仪表盘，包含 2×2 核心 KPI 卡片、官方配额卡片、支持鼠标悬停胶囊提示的 CoreGraphics 堆叠趋势图、Top 6 模型分布及当前会话上下文卡片，零右侧边栏与系统菜单栏入口。
- **独立弹出式配置面板（`⚙`）**：支持 8 项悬浮显示内容开关、自动隐藏与延迟配置、面板宽度滑块、**悬浮与详情页统一背景不透明度（`20%–100%`）**调节以及恢复默认（持久化至 `state.json`）。
- **运行态会话追踪**：严格跟随正在运行的会话，无运行中会话时保持显示上一个。

---

## [office-opener-v1.0.0] - 2026-12-17

**office-opener** 在 `DLA94/antigravity-plugins` 仓库中的首个公开发行版本。

### ✨ 新增功能 (Added)
- **对话内嵌可点击文档卡片（`present_documents`）**：基于 MCP App（`ui://office-opener/viewer.html`）在对话内直接渲染带格式徽标（`DOCX`、`PDF`、`PPTX`、`XLSX`、`WPS`）、文件大小与路径的交互卡片，点击即可打开本地文档。
- **侧边栏文档打开器（`open_document_launcher`）**：支持在侧边栏 `+` 菜单常驻打开，可粘贴本地路径或 `file://` 链接快速打开、查看最近文档并扫描指定目录。
- **直开与文件管理器定位（`open_document`、`reveal_in_finder`）**：支持模型或界面直接调用指定应用打开文档，或在 macOS 访达、Windows 资源管理器、Linux 文件管理器中定位。
- **跨平台应用探测与拉起**：覆盖 macOS（WPS / Microsoft Office / Preview / iWork）、Windows（WPS / Microsoft Office / `cmd start`）与 Linux（WPS / LibreOffice / `xdg-open`）。
- **全局默认偏好持久化（`set_default_app`）** 与 **内置激活规则（`rules/AGENTS.md`）**。

### 🔒 安全性与工程化 (Security & Packaging)
- 强制文档扩展名白名单校验，拦截可执行脚本；全程使用 `execFile` / `spawn` 参数数组调用系统命令，杜绝命令注入。
- 前端 MCP App HTML 完全自包含，严格满足 `default-src 'none'` CSP 规范。
- 预构建单文件 `dist/server.cjs` 与 `dist/app.html`，提供全平台一键安装/卸载脚本与 GitHub Actions 双平台 CI 校验。

[Unreleased]: https://github.com/DLA94/antigravity-plugins/compare/usage-monitor-v1.0.0...HEAD
[usage-monitor-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0
[office-opener-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0
