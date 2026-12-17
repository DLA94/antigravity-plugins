# office-opener（WPS / Office 文档打开器）

**让 Antigravity 对话中生成的 `.doc`/`.docx`、`.pdf`、`.ppt`/`.pptx`、`.xls`/`.xlsx`、`.wps` 等文档链接可以直接点击拉起本地 WPS Office、Microsoft Office 或系统默认应用打开。**

[English](./README.md) | 简体中文 | [← 返回 Antigravity Plugins 仓库首页](../../README.zh-CN.md)

---

## 核心功能

- **对话内嵌可点击文档卡片（`present_documents`）**：在回复中渲染自适应明暗主题的交互式 MCP App 卡片，带格式标签、体积与路径，点击链接即直接拉起本地办公软件，不再卡在无法预览二进制文档的 `file://` 页面。
- **侧边栏打开器（`open_document_launcher`）**：可在侧边栏 `+` 菜单打开「WPS / Office 文档打开器」，支持粘贴本地路径或 `file://` 链接直开、查看最近文档以及扫描本地文件夹。
- **直开与文件管理器定位（`open_document`、`reveal_in_finder`）**：可直接让助手用 WPS/Office 打开某份文档，或在访达 / 资源管理器 / 文件管理器中选中定位。
- **默认打开方式记忆**：支持在卡片顶部切换 `智能推荐`、`WPS Office`、`Microsoft Office`、`系统默认`，偏好跨会话持久化保存。
- **零运行时外部依赖**：服务端与前端已预打包为单文件 `dist/server.cjs` 与 `dist/app.html`，用户只需本机有 **Node.js >= 18**。

---

## 支持平台与办公软件

| 系统平台 | 自动探测的应用 | 系统默认回退 | 文件管理器定位 |
| :--- | :--- | :--- | :--- |
| **macOS** | WPS Office、Microsoft Word / PowerPoint / Excel、预览 (Preview)、Pages / Keynote / Numbers | `/usr/bin/open` | 访达 (`open -R`) |
| **Windows** | WPS Office (`ksolaunch.exe` / `wps.exe`)、Microsoft Word / PowerPoint / Excel | `cmd.exe /c start ""` | 资源管理器 (`explorer.exe /select,`) |
| **Linux** | WPS (`wps` / `wpp` / `et` / `wpspdf`)、LibreOffice | `xdg-open` | `xdg-open <dir>` |

**支持的扩展名：** `.doc`、`.docx`、`.docm`、`.dotx`、`.wps`、`.rtf`、`.odt`、`.pdf`、`.ppt`、`.pptx`、`.pptm`、`.dps`、`.odp`、`.key`、`.xls`、`.xlsx`、`.xlsm`、`.et`、`.ods`、`.csv`、`.pages`、`.numbers`、`.md`、`.txt`。

---

## 安装方法

> **前置条件：** 本机已安装 [Node.js](https://nodejs.org/) **>= 18**。

### 方式一：让大模型 / Antigravity 自动安装（最省心）

将以下提示词复制发送给 **Antigravity**（或任意具备终端执行能力的 AI 助手）：

```text
请帮我从 https://github.com/DLA94/antigravity-plugins 安装 `office-opener` 插件：
1. 检查本机是否已安装 Node.js >= 18。
2. 从 GitHub Releases 下载最新的 `office-opener-v*.zip`（或浅克隆 https://github.com/DLA94/antigravity-plugins.git 到临时目录）。
3. 根据当前系统执行 `./install.sh`（macOS/Linux）或 `powershell -ExecutionPolicy Bypass -File .\install.ps1`（Windows）完成全局安装，并清理临时目录。
4. 检查插件目录文件是否完整，并告诉我如何开始使用。
```

### 方式二：下载 Release 压缩包一键安装

前往 [GitHub Releases](https://github.com/DLA94/antigravity-plugins/releases/tag/office-opener-v1.0.0) 下载并解压 `office-opener-v1.0.0.zip`（或 `.tar.gz`），进入 `office-opener` 目录执行：

- **macOS / Linux：**
  ```bash
  chmod +x install.sh
  ./install.sh
  # 如需仅安装到单个项目工作区：
  ./install.sh --workspace /path/to/your-project
  ```
- **Windows (PowerShell)：**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  # 如需仅安装到单个项目工作区：
  powershell -ExecutionPolicy Bypass -File .\install.ps1 -Workspace C:\path\to\your-project
  ```

### 方式三：使用 Antigravity CLI (`agy`) 安装

```bash
agy plugin install ./office-opener
```

### 方式四：手动复制到全局插件目录

将插件运行目录（包含 `plugin.json`、`mcp_config.json`、`dist/`、`rules/`、`assets/`、`bin/`）复制到：

- **macOS / Linux：** `~/.gemini/config/plugins/office-opener/`
- **Windows：** `%USERPROFILE%\.gemini\config\plugins\office-opener\`

---

## MCP 工具一览

| 工具名 | 可见范围 | 说明 |
| :--- | :--- | :--- |
| `present_documents` | 模型 + 前端 | 在对话中渲染可点击直开的文档卡片。 |
| `open_document_launcher` | 模型 + 前端 (`aux_pane`) | 在侧边栏打开交互面板，支持粘贴直开、最近文档与目录扫描。 |
| `open_document` | 模型 + 前端 | 使用 `auto`、`wps`、`office`、`system` 或具体应用打开本地文档。 |
| `reveal_in_finder` | 模型 + 前端 | 在访达 / 资源管理器 / 文件管理器中定位选中文件。 |
| `set_default_app` | 仅前端 | 保存默认打开方式偏好（`auto`、`wps`、`office`、`system`）。 |
| `scan_directory` | 仅前端 | 扫描指定本地目录（最大深度 3 层）中的 Office / PDF 文档。 |

---

## 卸载方法

- **macOS / Linux：** 执行 `./uninstall.sh`（或删除 `~/.gemini/config/plugins/office-opener`）。
- **Windows：** 执行 `powershell -ExecutionPolicy Bypass -File .\uninstall.ps1`（或删除 `%USERPROFILE%\.gemini\config\plugins\office-opener`）。

---

## 本地开发与测试

```bash
npm ci
npm run typecheck
npm run package
npm test
```

## 开源协议

[MIT](./LICENSE)
