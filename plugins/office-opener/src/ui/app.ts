import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
  type McpUiHostContext,
} from "@modelcontextprotocol/ext-apps";

type DefaultApp = "auto" | "wps" | "office" | "system";
type DocumentCategory = "word" | "pdf" | "ppt" | "excel" | "text" | "other";

interface AppPresence {
  installed: boolean;
  name: string;
}

interface InstalledApps {
  wps: AppPresence;
  word: AppPresence;
  powerpoint: AppPresence;
  excel: AppPresence;
  preview: AppPresence;
  hasOfficeSuite: boolean;
}

interface DocumentItem {
  path: string;
  label?: string;
  name?: string;
  description?: string;
  ext: string;
  category: DocumentCategory;
  exists?: boolean;
  sizeBytes?: number;
  relativePath?: string;
  lastOpenedWith?: string;
}

interface StructuredPayload {
  mode: "inline" | "pane";
  platform?: string;
  title?: string;
  defaultApp: DefaultApp;
  installedApps: InstalledApps;
  files?: DocumentItem[];
  recentFiles?: DocumentItem[];
  scannedDirectory?: string;
  scannedFiles?: DocumentItem[];
}

interface RowFeedback {
  state: "idle" | "pending" | "ok" | "err";
  text: string;
}

const DEFAULT_APP_OPTIONS: Array<{ value: DefaultApp; label: string }> = [
  { value: "auto", label: "智能推荐" },
  { value: "wps", label: "WPS Office" },
  { value: "office", label: "Microsoft Office" },
  { value: "system", label: "系统默认" },
];

const app = new App({ name: "Office Opener", version: "1.0.0" }, {});

let payload: StructuredPayload | null = null;
let defaultApp: DefaultApp = "auto";
let activePaneTab: "recent" | "scan" = "recent";
let quickPathInput = "";
let scanDirInput = "";
let paneBanner: RowFeedback = { state: "idle", text: "" };
const rowStatus = new Map<string, RowFeedback>();

function applyTheme(ctx: Partial<McpUiHostContext> | undefined) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

function formatSize(bytes?: number): string {
  if (typeof bytes !== "number" || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getBadgeText(item: DocumentItem): string {
  const ext = item.ext.replace(/^\./, "").toUpperCase();
  if (ext) return ext.slice(0, 4);
  return "DOC";
}

function getBadgeClass(category: DocumentCategory): string {
  if (category === "word") return "doc-badge badge-word";
  if (category === "pdf") return "doc-badge badge-pdf";
  if (category === "ppt") return "doc-badge badge-ppt";
  if (category === "excel") return "doc-badge badge-excel";
  return "doc-badge badge-other";
}

function createExternalIcon(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.classList.add("doc-link-icon");

  const path1 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path1.setAttribute("d", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6");
  const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  poly.setAttribute("points", "15 3 21 3 21 9");
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", "10");
  line.setAttribute("y1", "14");
  line.setAttribute("x2", "21");
  line.setAttribute("y2", "3");

  svg.append(path1, poly, line);
  return svg;
}

function createFolderIcon(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z");
  svg.append(path);
  return svg;
}

function getSecondaryAction(
  item: DocumentItem,
  installed: InstalledApps,
  currentDefault: DefaultApp,
): { appId: string; label: string } | null {
  const supportsOffice =
    (item.category === "word" && installed.word.installed) ||
    (item.category === "ppt" && installed.powerpoint.installed) ||
    (item.category === "excel" && installed.excel.installed);

  if (currentDefault !== "wps" && installed.wps.installed) {
    return { appId: "wps", label: "用 WPS" };
  }
  if (currentDefault !== "office" && supportsOffice) {
    return { appId: "office", label: "用 Office" };
  }
  if (currentDefault !== "system") {
    return { appId: "system", label: "系统默认" };
  }
  return null;
}

async function handleOpenFile(filePath: string, appOverride?: string) {
  const targetApp = appOverride ?? defaultApp;
  rowStatus.set(filePath, { state: "pending", text: "正在调用本地应用打开…" });
  render();

  try {
    const res = await app.callServerTool({
      name: "open_document",
      arguments: { path: filePath, app: targetApp },
    });
    const sc = (res.structuredContent ?? {}) as { ok?: boolean; appName?: string; error?: string };
    if (res.isError || !sc.ok) {
      rowStatus.set(filePath, {
        state: "err",
        text: sc.error || "打开失败，请检查文件或目标应用是否存在。",
      });
    } else {
      rowStatus.set(filePath, {
        state: "ok",
        text: `已使用 ${sc.appName || "本地应用"} 打开`,
      });
    }
  } catch (err) {
    rowStatus.set(filePath, {
      state: "err",
      text: err instanceof Error ? err.message : String(err),
    });
  }
  render();
}

async function handleRevealInFinder(filePath: string) {
  const isMac = (payload?.platform ?? "darwin") === "darwin";
  const isWin = payload?.platform === "win32";
  const pendingText = isMac ? "正在打开访达…" : isWin ? "正在打开资源管理器…" : "正在打开文件管理器…";
  const doneText = isMac ? "已在访达中定位" : isWin ? "已在资源管理器中定位" : "已在文件管理器中打开";

  rowStatus.set(filePath, { state: "pending", text: pendingText });
  render();
  try {
    const res = await app.callServerTool({
      name: "reveal_in_finder",
      arguments: { path: filePath },
    });
    const sc = (res.structuredContent ?? {}) as { ok?: boolean; error?: string };
    if (res.isError || !sc.ok) {
      rowStatus.set(filePath, { state: "err", text: sc.error || "定位失败" });
    } else {
      rowStatus.set(filePath, { state: "ok", text: doneText });
    }
  } catch (err) {
    rowStatus.set(filePath, {
      state: "err",
      text: err instanceof Error ? err.message : String(err),
    });
  }
  render();
}

async function handleDefaultAppChange(nextDefault: DefaultApp) {
  defaultApp = nextDefault;
  if (payload) payload.defaultApp = nextDefault;
  render();
  try {
    await app.callServerTool({
      name: "set_default_app",
      arguments: { defaultApp: nextDefault },
    });
  } catch {
    // Non-fatal if persistence call fails; in-memory preference stays updated.
  }
}

function buildDefaultAppSelect(): HTMLSelectElement {
  const select = document.createElement("select");
  select.className = "select-control";
  select.title = "默认打开应用";
  for (const opt of DEFAULT_APP_OPTIONS) {
    const optionEl = document.createElement("option");
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    optionEl.selected = opt.value === defaultApp;
    select.append(optionEl);
  }
  select.addEventListener("change", () => {
    void handleDefaultAppChange(select.value as DefaultApp);
  });
  return select;
}

function buildDocumentRow(item: DocumentItem, installed: InstalledApps): HTMLElement {
  const row = document.createElement("div");
  row.className = "doc-row";

  const main = document.createElement("div");
  main.className = "doc-main";

  const badge = document.createElement("span");
  badge.className = getBadgeClass(item.category);
  badge.textContent = getBadgeText(item);

  const info = document.createElement("div");
  info.className = "doc-info";

  const linkBtn = document.createElement("button");
  linkBtn.type = "button";
  linkBtn.className = "doc-link";
  linkBtn.disabled = item.exists === false;
  linkBtn.title = item.path;

  const linkText = document.createElement("span");
  linkText.className = "doc-link-text";
  linkText.textContent = item.label || item.name || item.path;
  linkBtn.append(linkText, createExternalIcon());
  linkBtn.addEventListener("click", () => {
    void handleOpenFile(item.path);
  });

  const meta = document.createElement("div");
  meta.className = "doc-meta";
  const parts: string[] = [];
  if (item.description) parts.push(item.description);
  const size = formatSize(item.sizeBytes);
  if (size) parts.push(size);
  if (item.exists === false) parts.push("文件不存在");
  if (parts.length > 0) {
    const metaText = document.createElement("span");
    metaText.textContent = parts.join(" · ");
    meta.append(metaText);
  }

  const pathSpan = document.createElement("span");
  pathSpan.className = "doc-path";
  pathSpan.textContent = item.relativePath || item.path;
  pathSpan.title = item.path;
  meta.append(pathSpan);

  info.append(linkBtn, meta);

  const feedback = rowStatus.get(item.path);
  if (feedback && feedback.state !== "idle") {
    const statusEl = document.createElement("div");
    statusEl.className = `doc-status ${feedback.state}`;
    statusEl.textContent = feedback.text;
    info.append(statusEl);
  }

  main.append(badge, info);

  const actions = document.createElement("div");
  actions.className = "doc-actions";

  const secondary = getSecondaryAction(item, installed, defaultApp);
  if (secondary && item.exists !== false) {
    const secBtn = document.createElement("button");
    secBtn.type = "button";
    secBtn.className = "btn";
    secBtn.textContent = secondary.label;
    secBtn.addEventListener("click", () => {
      void handleOpenFile(item.path, secondary.appId);
    });
    actions.append(secBtn);
  }

  const isMac = (payload?.platform ?? "darwin") === "darwin";
  const isWin = payload?.platform === "win32";
  const revealTitle = isMac ? "在访达中显示" : isWin ? "在资源管理器中显示" : "在文件管理器中打开";

  const finderBtn = document.createElement("button");
  finderBtn.type = "button";
  finderBtn.className = "btn btn-icon";
  finderBtn.title = revealTitle;
  finderBtn.setAttribute("aria-label", revealTitle);
  finderBtn.disabled = item.exists === false;
  finderBtn.append(createFolderIcon());
  finderBtn.addEventListener("click", () => {
    void handleRevealInFinder(item.path);
  });
  actions.append(finderBtn);

  row.append(main, actions);
  return row;
}

function renderInline(root: HTMLElement, data: StructuredPayload) {
  root.className = "app-root mode-inline";

  const header = document.createElement("div");
  header.className = "header-bar";

  const titleEl = document.createElement("div");
  titleEl.className = "header-title";
  titleEl.textContent = data.title || "点击文档链接直接用 WPS / Office 打开";

  const controls = document.createElement("div");
  controls.className = "header-controls";
  const label = document.createElement("span");
  label.textContent = "默认打开:";
  controls.append(label, buildDefaultAppSelect());

  header.append(titleEl, controls);
  root.append(header);

  const files = data.files ?? [];
  if (files.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "暂无可展示的文档。";
    root.append(empty);
    return;
  }

  const list = document.createElement("div");
  list.className = "doc-list";
  for (const file of files) {
    list.append(buildDocumentRow(file, data.installedApps));
  }
  root.append(list);
}

async function handleQuickOpenSubmit(appOverride?: string) {
  const target = quickPathInput.trim();
  if (!target) {
    paneBanner = { state: "err", text: "请输入本地文件路径或 file:// 链接。" };
    render();
    return;
  }
  paneBanner = { state: "pending", text: "正在打开文档…" };
  render();
  try {
    const res = await app.callServerTool({
      name: "open_document",
      arguments: { path: target, app: appOverride ?? defaultApp },
    });
    const sc = (res.structuredContent ?? {}) as { ok?: boolean; appName?: string; path?: string; error?: string };
    if (res.isError || !sc.ok) {
      paneBanner = { state: "err", text: sc.error || "打开失败" };
    } else {
      paneBanner = {
        state: "ok",
        text: `已使用 ${sc.appName || "本地应用"} 打开：${sc.path || target}`,
      };
    }
  } catch (err) {
    paneBanner = {
      state: "err",
      text: err instanceof Error ? err.message : String(err),
    };
  }
  render();
}

async function handleScanDirectorySubmit() {
  const dir = scanDirInput.trim();
  if (!dir) {
    paneBanner = { state: "err", text: "请输入要扫描的本地目录路径。" };
    render();
    return;
  }
  paneBanner = { state: "pending", text: "正在扫描目录…" };
  render();
  try {
    const res = await app.callServerTool({
      name: "scan_directory",
      arguments: { directory: dir },
    });
    const sc = (res.structuredContent ?? {}) as {
      ok?: boolean;
      dirPath?: string;
      files?: DocumentItem[];
      error?: string;
    };
    if (res.isError || !sc.ok) {
      paneBanner = { state: "err", text: sc.error || "扫描目录失败" };
    } else {
      if (payload) {
        payload.scannedDirectory = sc.dirPath;
        payload.scannedFiles = sc.files ?? [];
      }
      paneBanner = {
        state: "ok",
        text: `在 ${sc.dirPath} 中找到 ${(sc.files ?? []).length} 个文档`,
      };
    }
  } catch (err) {
    paneBanner = {
      state: "err",
      text: err instanceof Error ? err.message : String(err),
    };
  }
  render();
}

function renderPane(root: HTMLElement, data: StructuredPayload) {
  root.className = "app-root mode-pane";

  const header = document.createElement("div");
  header.className = "header-bar";

  const titleEl = document.createElement("div");
  titleEl.className = "header-title";
  titleEl.textContent = "WPS / Office 文档打开器";

  const controls = document.createElement("div");
  controls.className = "header-controls";
  const label = document.createElement("span");
  label.textContent = "默认打开:";
  controls.append(label, buildDefaultAppSelect());
  header.append(titleEl, controls);
  root.append(header);

  const chips = document.createElement("div");
  chips.className = "chips-row";
  const chipApps: Array<[string, boolean]> = [
    ["WPS Office", data.installedApps.wps.installed],
    ["Microsoft Word", data.installedApps.word.installed],
    ["PowerPoint", data.installedApps.powerpoint.installed],
    ["Excel", data.installedApps.excel.installed],
  ];
  if ((data.platform ?? "darwin") === "darwin") {
    chipApps.push(["预览 Preview", data.installedApps.preview.installed]);
  }
  for (const [name, installed] of chipApps) {
    const chip = document.createElement("span");
    chip.className = `app-chip ${installed ? "installed" : ""}`;
    const dot = document.createElement("span");
    dot.className = "dot";
    const text = document.createElement("span");
    text.textContent = installed ? name : `${name} (未安装)`;
    chip.append(dot, text);
    chips.append(chip);
  }
  root.append(chips);

  const quickSection = document.createElement("div");
  quickSection.className = "pane-section";
  const quickGroup = document.createElement("div");
  quickGroup.className = "input-group";

  const quickInput = document.createElement("input");
  quickInput.type = "text";
  quickInput.className = "text-input";
  quickInput.placeholder = "粘贴本地路径或 file:// 文档链接（如 .docx / .pdf / .pptx）";
  quickInput.value = quickPathInput;
  quickInput.addEventListener("input", () => {
    quickPathInput = quickInput.value;
  });
  quickInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      void handleQuickOpenSubmit();
    }
  });

  const openBtn = document.createElement("button");
  openBtn.type = "button";
  openBtn.className = "btn btn-primary";
  openBtn.textContent = "打开";
  openBtn.addEventListener("click", () => {
    void handleQuickOpenSubmit();
  });
  quickGroup.append(quickInput, openBtn);
  quickSection.append(quickGroup);

  if (paneBanner.state !== "idle" && paneBanner.text) {
    const banner = document.createElement("div");
    banner.className = `pane-banner ${paneBanner.state}`;
    banner.textContent = paneBanner.text;
    quickSection.append(banner);
  }
  root.append(quickSection);

  const tabsBar = document.createElement("div");
  tabsBar.className = "tabs-bar";

  const recentTab = document.createElement("button");
  recentTab.type = "button";
  recentTab.className = `tab-btn ${activePaneTab === "recent" ? "active" : ""}`;
  recentTab.textContent = `最近文档 (${(data.recentFiles ?? []).length})`;
  recentTab.addEventListener("click", () => {
    activePaneTab = "recent";
    render();
  });

  const scanTab = document.createElement("button");
  scanTab.type = "button";
  scanTab.className = `tab-btn ${activePaneTab === "scan" ? "active" : ""}`;
  scanTab.textContent = "扫描目录";
  scanTab.addEventListener("click", () => {
    activePaneTab = "scan";
    render();
  });

  tabsBar.append(recentTab, scanTab);
  root.append(tabsBar);

  if (activePaneTab === "recent") {
    const recent = data.recentFiles ?? [];
    if (recent.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state pane-section";
      empty.textContent = "还没有打开过文档。对话中生成或提及文档后，会出现在这里。";
      root.append(empty);
    } else {
      const list = document.createElement("div");
      list.className = "doc-list";
      for (const item of recent) {
        list.append(buildDocumentRow(item, data.installedApps));
      }
      root.append(list);
    }
    return;
  }

  const scanSection = document.createElement("div");
  scanSection.className = "pane-section";
  const scanGroup = document.createElement("div");
  scanGroup.className = "input-group";

  const scanInput = document.createElement("input");
  scanInput.type = "text";
  scanInput.className = "text-input";
  scanInput.placeholder = "输入本地目录路径（例如 ~/Documents 或 D:\\Documents）";
  scanInput.value = scanDirInput || data.scannedDirectory || "";
  scanInput.addEventListener("input", () => {
    scanDirInput = scanInput.value;
  });
  scanInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      void handleScanDirectorySubmit();
    }
  });

  const scanBtn = document.createElement("button");
  scanBtn.type = "button";
  scanBtn.className = "btn";
  scanBtn.textContent = "扫描";
  scanBtn.addEventListener("click", () => {
    void handleScanDirectorySubmit();
  });

  scanGroup.append(scanInput, scanBtn);
  scanSection.append(scanGroup);
  root.append(scanSection);

  const scanned = data.scannedFiles ?? [];
  if (scanned.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state pane-section";
    empty.textContent = data.scannedDirectory
      ? `目录 ${data.scannedDirectory} 中没有找到 Office / PDF 文档。`
      : "输入本地文件夹路径并点击「扫描」，可列出其中所有 Office / PDF 文档。";
    root.append(empty);
  } else {
    const list = document.createElement("div");
    list.className = "doc-list";
    for (const item of scanned) {
      list.append(buildDocumentRow(item, data.installedApps));
    }
    root.append(list);
  }
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;
  root.innerHTML = "";

  if (!payload) {
    const loading = document.createElement("div");
    loading.className = "loading-state";
    loading.textContent = "正在加载文档列表…";
    root.append(loading);
    return;
  }

  if (payload.mode === "pane") {
    renderPane(root, payload);
  } else {
    renderInline(root, payload);
  }
}

// Register all handlers BEFORE calling app.connect().
app.ontoolinput = ({ arguments: args }) => {
  const rawFiles = Array.isArray(args?.files) ? (args.files as Array<{ path?: string; label?: string }>) : [];
  if (rawFiles.length > 0 && !payload) {
    payload = {
      mode: "inline",
      title: typeof args?.title === "string" ? args.title : "正在准备文档链接…",
      defaultApp,
      installedApps: {
        wps: { installed: true, name: "WPS Office" },
        word: { installed: false, name: "Microsoft Word" },
        powerpoint: { installed: false, name: "Microsoft PowerPoint" },
        excel: { installed: false, name: "Microsoft Excel" },
        preview: { installed: true, name: "预览 (Preview)" },
        hasOfficeSuite: false,
      },
      files: rawFiles
        .filter((f) => typeof f.path === "string")
        .map((f) => {
          const p = f.path as string;
          const dot = p.lastIndexOf(".");
          const ext = dot !== -1 ? p.slice(dot).toLowerCase() : "";
          return {
            path: p,
            label: f.label,
            ext,
            category: ext === ".pdf" ? "pdf" : "word",
          };
        }),
    };
    render();
  }
};

app.ontoolresult = (result) => {
  const sc = result?.structuredContent as StructuredPayload | undefined;
  if (!sc) return;
  payload = sc;
  defaultApp = sc.defaultApp || "auto";
  if (sc.scannedDirectory && !scanDirInput) {
    scanDirInput = sc.scannedDirectory;
  }
  render();
};

app.onhostcontextchanged = (ctx) => {
  applyTheme(ctx);
};

async function bootstrap() {
  await app.connect();
  applyTheme(app.getHostContext());
}

bootstrap().catch((err) => {
  const root = document.getElementById("app");
  if (root) {
    root.innerHTML = "";
    const el = document.createElement("div");
    el.className = "empty-state";
    el.textContent = `初始化失败：${err instanceof Error ? err.message : String(err)}`;
    root.append(el);
  }
});
