# Usage Monitor（Antigravity 原生悬浮监控面板）

English | [简体中文](./README.zh-CN.md)

面向 **Google Antigravity (macOS)** 的**原生常驻悬浮 HUD** 插件——不在 Antigravity 右侧边栏注册任何面板入口、不占用顶部系统菜单栏，随应用启动自动贴靠左侧边栏底部：

- **左下角可配置悬浮面板**：固定贴靠 Antigravity 左侧边栏底部（默认宽度 `242px`，不超过左侧边栏，支持 `200–280 px` 自定义）：
  - 当前会话模型名称与运行状态指示灯
  - 当前会话上下文进度条（`0%` 绿 → `50%` 黄 → `100%` 暗红渐变 + 压缩阈值刻度线），随活动会话实时切换
  - 区分 **Gemini** 与 **Claude** 模型的 `5h` / `周` 官方配额进度条（`100%` 绿 → `50%` 黄 → `0%` 暗红渐变 + 可选重置倒计时，基于 `agy usage --json`）
  - 今日总用量、调用次数与缓存命中率
- **边缘呼出与智能自动隐藏**：鼠标移至屏幕或窗口左侧边缘自动滑出；鼠标移开所有面板区域超过设定延迟（默认 `3` 秒，可选 `3s / 5s / 10s / 30s`）后，自动关闭 Usage 详情页与配置页并收起悬浮面板。
- **悬浮窗右侧 `1d / 7d / 30d` Usage 统计详情页**：点击悬浮面板在其紧邻右侧弹出原生统计仪表盘：
  - 2×2 核心 KPI 卡片网格（总 Token、缓存命中率、模型调用、工具调用）
  - 官方配额（`agy CLI`）状态与进度条卡片
  - 交互式堆叠 Token 趋势柱状图（支持鼠标悬停显示精确数值胶囊）
  - Top 6 模型用量分布与当前会话上下文详情卡片
- **独立弹出式配置面板（`⚙`）**：点击悬浮面板或详情页上的 `⚙` 按钮弹出配置界面，支持 8 项悬浮显示内容开关、自动隐藏与延迟设置、面板宽度滑块、**悬浮与详情页统一背景不透明度（`20%–100%`）**调节以及恢复默认。
- **零权限窗口跟随**：通过 `CGWindowListCopyWindowInfo` 追踪 Antigravity 窗口坐标，**无需录屏或辅助功能权限**。

## 环境要求

- **macOS**（支持直接运行预构建的 `dist/usage-hud`；仅从源码重新编译 Swift 时需要 Command Line Tools）
- **Node.js >= 18**
- **官方 `agy` CLI**（可选，用于读取 5h/周官方配额；在终端运行一次 `agy` 完成登录即可，未登录时优雅降级显示）

## 安装方式

### 全局安装（推荐）

```bash
chmod +x install.sh && ./install.sh
```

### 项目级安装

```bash
./install.sh --workspace /path/to/your/project
```

### 通过 Antigravity CLI (`agy`) 安装

```bash
agy plugin install ./plugins/usage-monitor
```

## 卸载方式

```bash
chmod +x uninstall.sh && ./uninstall.sh
```

## 本地开发与测试

```bash
npm install
npm run typecheck
npm run package
npm test
```
