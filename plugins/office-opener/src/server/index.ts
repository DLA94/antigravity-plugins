import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import {
  detectInstalledApps,
  getDocumentCategory,
  launchDocument,
  normalizeFilePath,
  revealInFinder,
  scanDirectoryForDocs,
  type DefaultAppPreference,
  type DocumentCategory,
  type OpenAppId,
} from "./apps.js";
import { PluginStorage, type RecentDocumentRecord } from "./storage.js";

const VIEWER_RESOURCE_URI = "ui://office-opener/viewer.html";

const DEFAULT_APP_ENUM = z.enum(["auto", "wps", "office", "system"]);
const OPEN_APP_ENUM = z.enum([
  "auto",
  "wps",
  "office",
  "system",
  "word",
  "powerpoint",
  "excel",
  "preview",
  "pages",
  "keynote",
  "numbers",
]);

interface PresentedDocumentItem {
  path: string;
  label: string;
  description?: string;
  ext: string;
  category: DocumentCategory;
  exists: boolean;
  sizeBytes?: number;
  mtimeMs?: number;
}

function parseDataDirFromArgv(argv: string[]): string {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--data-dir=")) {
      const value = arg.slice("--data-dir=".length).trim();
      if (value) return normalizeFilePath(value);
    }
    if (arg === "--data-dir" && argv[i + 1]) {
      const value = argv[i + 1].trim();
      if (value) return normalizeFilePath(value);
    }
  }
  if (process.env.OFFICE_OPENER_DATA_DIR) {
    return normalizeFilePath(process.env.OFFICE_OPENER_DATA_DIR);
  }
  return path.join(os.homedir(), ".gemini", "config", "plugins", "office-opener", ".data");
}

function resolveAppHtmlPath(): string {
  if (process.env.OFFICE_OPENER_APP_HTML) {
    return normalizeFilePath(process.env.OFFICE_OPENER_APP_HTML);
  }
  return path.join(__dirname, "app.html");
}

function enrichFileItem(input: {
  path: string;
  label?: string;
  description?: string;
}): PresentedDocumentItem {
  const resolved = normalizeFilePath(input.path);
  const ext = path.extname(resolved).toLowerCase();
  const category = getDocumentCategory(ext);
  const label = input.label?.trim() || path.basename(resolved);

  let exists = false;
  let sizeBytes: number | undefined;
  let mtimeMs: number | undefined;

  try {
    const stat = fs.statSync(resolved);
    if (stat.isFile()) {
      exists = true;
      sizeBytes = stat.size;
      mtimeMs = stat.mtimeMs;
    }
  } catch {
    exists = false;
  }

  return {
    path: resolved,
    label,
    description: input.description?.trim() || undefined,
    ext,
    category,
    exists,
    sizeBytes,
    mtimeMs,
  };
}

function toAppCapabilitiesSummary() {
  const installed = detectInstalledApps();
  return {
    wps: {
      installed: installed.wps.installed,
      name: installed.wps.name,
    },
    word: {
      installed: installed.word.installed,
      name: installed.word.name,
    },
    powerpoint: {
      installed: installed.powerpoint.installed,
      name: installed.powerpoint.name,
    },
    excel: {
      installed: installed.excel.installed,
      name: installed.excel.name,
    },
    preview: {
      installed: installed.preview.installed,
      name: installed.preview.name,
    },
    hasOfficeSuite: installed.hasOfficeSuite,
  };
}

function formatSize(bytes?: number): string {
  if (typeof bytes !== "number" || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function main() {
  const dataDir = parseDataDirFromArgv(process.argv.slice(2));
  const storage = new PluginStorage(dataDir);
  const appHtmlPath = resolveAppHtmlPath();

  const server = new McpServer({
    name: "office-opener",
    version: "1.0.0",
  });

  const resourceMeta = {
    ui: {
      prefersBorder: false,
    },
    "com.google.antigravity/ui": {
      scrollable: false,
    },
  };

  registerAppResource(
    server,
    "Office Opener Viewer",
    VIEWER_RESOURCE_URI,
    {
      description: "Interactive launcher to open Office and PDF files directly in WPS Office or Microsoft Office",
      _meta: resourceMeta,
    },
    async () => {
      const html = fs.readFileSync(appHtmlPath, "utf8");
      return {
        contents: [
          {
            uri: VIEWER_RESOURCE_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
            _meta: resourceMeta,
          },
        ],
      };
    },
  );

  // 1. Inline clickable document links card
  registerAppTool(
    server,
    "present_documents",
    {
      title: "展示可点击打开的文档卡片",
      description:
        "在对话内渲染可点击的文档卡片，点击文档链接即可直接调用 WPS Office、Microsoft Office 或系统默认应用打开本地 doc/docx/pdf/ppt/pptx/xls/xlsx 文件。",
      inputSchema: {
        files: z
          .array(
            z.object({
              path: z.string().describe("本地文件路径或 file:// URI"),
              label: z.string().optional().describe("展示名称，默认使用文件名"),
              description: z.string().optional().describe("可选备注说明"),
            }),
          )
          .min(1)
          .describe("要展示的文档列表"),
        title: z.string().optional().describe("卡片标题，如「点击直接用 WPS / Office 打开」"),
        preferredApp: DEFAULT_APP_ENUM.optional().describe("默认打开方式偏好（不填则使用用户已保存偏好）"),
      },
      _meta: {
        ui: {
          resourceUri: VIEWER_RESOURCE_URI,
          visibility: ["model", "app"],
        },
      },
    },
    async ({ files, title, preferredApp }) => {
      const items = files.map(enrichFileItem);
      const now = Date.now();
      const recentEntries: RecentDocumentRecord[] = items
        .filter((item) => item.exists)
        .map((item, idx) => ({
          path: item.path,
          label: item.label,
          description: item.description,
          ext: item.ext,
          category: item.category,
          sizeBytes: item.sizeBytes,
          lastUsedAt: now + (items.length - idx),
        }));
      if (recentEntries.length > 0) {
        storage.upsertRecentDocuments(recentEntries);
      }

      const prefs = storage.getPreferences();
      const installedApps = toAppCapabilitiesSummary();
      const effectiveDefaultApp: DefaultAppPreference = preferredApp ?? prefs.defaultApp;

      const summaryLines = items.map((item) => {
        const sizeLabel = item.sizeBytes ? ` (${formatSize(item.sizeBytes)})` : "";
        const status = item.exists ? "" : " [文件不存在]";
        return `- ${item.label}${sizeLabel}${status}: ${item.path}`;
      });

      return {
        content: [
          {
            type: "text",
            text: `已展示 ${items.length} 个可点击文档（点击卡片内链接可直接使用 WPS / Office 打开）：\n${summaryLines.join("\n")}`,
          },
        ],
        structuredContent: {
          mode: "inline",
          platform: process.platform,
          title: title?.trim() || "点击文档链接直接用 WPS / Office 打开",
          defaultApp: effectiveDefaultApp,
          installedApps,
          files: items,
        },
      };
    },
  );

  // 2. Side pane entrypoint tool (must accept {} with all args optional)
  registerAppTool(
    server,
    "open_document_launcher",
    {
      title: "WPS / Office 文档打开器",
      description:
        "在侧边栏打开 WPS / Office 文档打开器，支持快速粘贴路径或 file:// 链接打开、查看最近文档、扫描目录并切换默认打开应用。",
      inputSchema: {
        directory: z.string().optional().describe("可选：初始扫描的本地目录路径"),
      },
      _meta: {
        ui: {
          resourceUri: VIEWER_RESOURCE_URI,
          visibility: ["model", "app"],
        },
        "com.google.antigravity/ui": {
          entrypoints: [{ type: "aux_pane", title: "WPS / Office 文档打开器" }],
        },
      },
    },
    async (args) => {
      const prefs = storage.getPreferences();
      const installedApps = toAppCapabilitiesSummary();
      const recentFiles = storage.getRecentDocuments().map((rec) => {
        const enriched = enrichFileItem({
          path: rec.path,
          label: rec.label,
          description: rec.description,
        });
        return {
          ...enriched,
          lastUsedAt: rec.lastUsedAt,
          lastOpenedWith: rec.lastOpenedWith,
        };
      });

      let scannedDirectory: string | undefined;
      let scannedFiles: ReturnType<typeof scanDirectoryForDocs>["files"] = [];
      if (args?.directory) {
        try {
          const scanned = scanDirectoryForDocs(args.directory);
          scannedDirectory = scanned.dirPath;
          scannedFiles = scanned.files;
        } catch {
          // Ignore invalid optional initial directory and keep pane usable.
        }
      }

      return {
        content: [
          {
            type: "text",
            text: `已打开 WPS / Office 文档打开器（最近文档 ${recentFiles.length} 个）。`,
          },
        ],
        structuredContent: {
          mode: "pane",
          platform: process.platform,
          defaultApp: prefs.defaultApp,
          installedApps,
          recentFiles,
          scannedDirectory,
          scannedFiles,
        },
      };
    },
  );

  // 3. Direct document launcher (callable by both model and UI app)
  server.registerTool(
    "open_document",
    {
      title: "用 WPS / Office 打开本地文档",
      description:
        "直接调用本地 WPS Office、Microsoft Office（Word/PowerPoint/Excel）或系统默认应用打开指定文档（支持 macOS / Windows / Linux，支持 doc/docx/pdf/ppt/pptx/xls/xlsx 等）。",
      inputSchema: {
        path: z.string().describe("本地文件路径或 file:// URI"),
        app: OPEN_APP_ENUM.optional().describe("指定打开方式：auto（智能选择）、wps、office、system 或具体应用名"),
      },
      _meta: {
        ui: {
          visibility: ["model", "app"],
        },
      },
    },
    async ({ path: rawPath, app }) => {
      const prefs = storage.getPreferences();
      const result = await launchDocument(rawPath, app as OpenAppId | undefined, prefs.defaultApp);

      if (result.ok) {
        const ext = path.extname(result.path).toLowerCase();
        let sizeBytes: number | undefined;
        try {
          sizeBytes = fs.statSync(result.path).size;
        } catch {
          sizeBytes = undefined;
        }
        storage.upsertRecentDocuments([
          {
            path: result.path,
            label: path.basename(result.path),
            ext,
            category: getDocumentCategory(ext),
            sizeBytes,
            lastUsedAt: Date.now(),
            lastOpenedWith: result.appName,
          },
        ]);
      }

      return {
        isError: !result.ok,
        content: [
          {
            type: "text",
            text: result.ok
              ? `已使用 ${result.appName} 打开：${result.path}`
              : `打开失败：${result.error}`,
          },
        ],
        structuredContent: { ...result },
      };
    },
  );

  // 4. Reveal in file manager (callable by both model and UI app)
  server.registerTool(
    "reveal_in_finder",
    {
      title: "在文件管理器中定位文件",
      description: "在本地文件管理器（macOS 访达 / Windows 资源管理器 / Linux 文件管理器）中定位指定的文档或目录。",
      inputSchema: {
        path: z.string().describe("本地文件路径或 file:// URI"),
      },
      _meta: {
        ui: {
          visibility: ["model", "app"],
        },
      },
    },
    async ({ path: rawPath }) => {
      const result = await revealInFinder(rawPath);
      return {
        isError: !result.ok,
        content: [
          {
            type: "text",
            text: result.ok
              ? `已在文件管理器中定位：${result.path}`
              : `定位失败：${result.error}`,
          },
        ],
        structuredContent: { ...result },
      };
    },
  );

  // 5. Persist default opener preference (app-only)
  server.registerTool(
    "set_default_app",
    {
      title: "设置默认文档打开方式",
      description: "保存用户偏好的默认文档打开应用（auto / wps / office / system）。",
      inputSchema: {
        defaultApp: DEFAULT_APP_ENUM,
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async ({ defaultApp }) => {
      const saved = storage.setDefaultApp(defaultApp);
      return {
        content: [
          {
            type: "text",
            text: `默认打开方式已保存为：${saved.defaultApp}`,
          },
        ],
        structuredContent: { ...saved },
      };
    },
  );

  // 6. Scan a local directory for Office / PDF files (app-only)
  server.registerTool(
    "scan_directory",
    {
      title: "扫描目录中的文档",
      description: "扫描指定本地目录中的 Office 和 PDF 文档列表。",
      inputSchema: {
        directory: z.string().describe("要扫描的目录路径"),
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async ({ directory }) => {
      try {
        const scanned = scanDirectoryForDocs(directory);
        return {
          content: [
            {
              type: "text",
              text: `在 ${scanned.dirPath} 找到 ${scanned.files.length} 个文档。`,
            },
          ],
          structuredContent: {
            ok: true,
            dirPath: scanned.dirPath,
            files: scanned.files,
          },
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          isError: true,
          content: [{ type: "text", text: `扫描失败：${message}` }],
          structuredContent: { ok: false, error: message, files: [] },
        };
      }
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("[office-opener] fatal error:", err);
  process.exit(1);
});
