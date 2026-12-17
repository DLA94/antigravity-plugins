# 更新日志 (Changelog)

[English](./CHANGELOG.md) | 简体中文

本文件记录本仓库中所有插件的重要变更。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，各插件版本号遵循 [语义化版本 (Semantic Versioning)](https://semver.org/lang/zh-CN/)。

---

## [Unreleased]

- 后续新增 Antigravity 插件与功能迭代预留区。

---

## [usage-monitor-v1.0.0] - 2026-12-17

**usage-monitor** 在 `DLA94/antigravity-plugins` 仓库中的首个发行版本。

### 新增 (Added)
- **左下角可配置悬浮面板**：贴靠 Antigravity 左侧边栏底部（默认 `242×258`，支持 `200–280 px` 宽度调整），实时显示当前模型名、会话上下文进度条（`0%` 绿 → `50%` 黄 → `100%` 暗红渐变 + 压缩阈值刻度线）、**Gemini** 与 **Claude** 独立 `5h`/周官方配额（`100%` 绿 → `50%` 黄 → `0%` 暗红渐变 + 可选重置倒计时）以及今日总用量、调用次数与缓存命中率。
- **边缘呼出与全联动自动隐藏**：鼠标移至屏幕或窗口左侧边缘呼出面板；离开所有面板区域超过设定延迟（默认 `3` 秒，可选 `3s / 5s / 10s / 30s`）后自动关闭 Usage 详情页与配置页并收起悬浮面板。
- **悬浮窗右侧 `1d / 7d / 30d` Usage 统计详情页**：点击悬浮面板在其紧邻右侧弹出原生统计仪表盘，包含 2×2 核心 KPI 卡片、官方配额卡片、支持悬停提示的 CoreGraphics 堆叠趋势图、Top 6 模型分布及当前会话上下文详情，零右侧边栏与系统菜单栏入口。
- **独立弹出配置面板（`⚙`）**：支持 8 项悬浮显示内容开关、自动隐藏与延迟配置、面板宽度滑块、**悬浮与详情页统一背景不透明度（`20%–100%`）**调节以及恢复默认（持久化至 `state.json`）。
- **运行态会话追踪**：严格跟随正在运行的会话，无运行中会话时保持显示上一个。

---

## [office-opener-v1.0.0] - 2026-12-17

**office-opener** 在 `DLA94/antigravity-plugins` 仓库中的首个公开发行版本。

### 新增 (Added)
- **对话内嵌可点击文档卡片（`present_documents`）**：基于 MCP App（`ui://office-opener/viewer.html`）在对话内直接渲染带格式徽标（`DOCX`、`PDF`、`PPTX`、`XLSX`、`WPS`）、文件大小与路径的交互卡片，点击即可打开本地文档。
- **侧边栏文档打开器（`open_document_launcher`）**：支持在侧边栏 `+` 菜单常驻打开，可粘贴本地路径或 `file://` 链接快速打开、查看最近文档并扫描指定目录。
- **直开与文件管理器定位（`open_document`、`reveal_in_finder`）**：支持模型或界面直接调用指定应用打开文档，或在 macOS 访达、Windows 资源管理器、Linux 文件管理器中定位。
- **跨平台应用探测与拉起**：
  - **macOS (`darwin`)**：支持 WPS Office（`com.kingsoft.wpsoffice.mac`）、Microsoft Word/PowerPoint/Excel、预览 (Preview)、Pages/Keynote/Numbers（基于 `/usr/bin/open`）。
  - **Windows (`win32`)**：自动探测 WPS Office（`ksolaunch.exe` / `office6\wps.exe`）、Microsoft Office（`WINWORD.EXE` / `POWERPNT.EXE` / `EXCEL.EXE`）及系统默认（`cmd.exe /c start ""`），采用分离进程方式启动不阻塞。
  - **Linux (`linux`)**：支持 `wps` / `wpp` / `et` / `wpspdf`、LibreOffice 与 `xdg-open`。
- **全局默认偏好持久化（`set_default_app`）**：在 `${PLUGIN_DATA}/preferences.json` 中记忆用户的默认打开方式（`智能推荐` / `WPS Office` / `Microsoft Office` / `系统默认`）。
- **内置激活规则（`rules/AGENTS.md`）**：当对话生成、更新或定位到 Office/PDF 文档时，自动调用 `present_documents` 展示可点击直开卡片。
- **免依赖打包与一键安装脚本**：将服务端与前端打包为单文件 `dist/server.cjs` 与 `dist/app.html`（运行时无需 `node_modules`），提供 `install.sh` / `uninstall.sh`（macOS/Linux）与 `install.ps1` / `uninstall.ps1`（Windows）。
- **CI 与自动化打包校验**：配置 Ubuntu + macOS 双平台 GitHub Actions CI、打包纯净度审计、无杂质 `.zip` / `.tar.gz` 压缩包与 `SHA256SUMS.txt`。

### 安全性 (Security)
- 强制文档扩展名白名单校验，拦截可执行脚本（如 `.sh` 等）。
- 全程使用 `execFile` / `spawn` 参数数组调用系统命令，杜绝 Shell 字符串拼接注入风险。
- 前端 MCP App HTML 完全自包含，无任何外部网络脚本或样式依赖，严格满足 `default-src 'none'` CSP 规范。

[Unreleased]: https://github.com/DLA94/antigravity-plugins/compare/usage-monitor-v1.0.0...HEAD
[usage-monitor-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/usage-monitor-v1.0.0
[office-opener-v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0
