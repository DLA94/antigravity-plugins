# 更新日志 (Changelog)

简体中文 | [English](./CHANGELOG.en.md) | [← 返回插件文档](./README.md)

本文件记录 **office-opener** 插件的所有重要变更。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本 (Semantic Versioning)](https://semver.org/lang/zh-CN/)。

---

## 📋 版本速览

| 版本标签 | 发布日期 | 摘要 |
| :--- | :--- | :--- |
| `[v1.0.0]` | `2026-12-17` | 跨平台 Office / PDF 一键直开 MCP App 插件首个发行版 |

---

## [v1.0.0] - 2026-12-17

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

[v1.0.0]: https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0
