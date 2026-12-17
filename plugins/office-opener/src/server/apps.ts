import { execFile, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type DefaultAppPreference = "auto" | "wps" | "office" | "system";

export type ConcreteAppId =
  | "wps"
  | "word"
  | "powerpoint"
  | "excel"
  | "preview"
  | "pages"
  | "keynote"
  | "numbers";

export type OpenAppId = DefaultAppPreference | ConcreteAppId;

export type DocumentCategory = "word" | "pdf" | "ppt" | "excel" | "text" | "other";

export const ALLOWED_EXTENSIONS = new Set([
  ".doc",
  ".docx",
  ".docm",
  ".dotx",
  ".wps",
  ".rtf",
  ".odt",
  ".pdf",
  ".ppt",
  ".pptx",
  ".pptm",
  ".dps",
  ".odp",
  ".key",
  ".xls",
  ".xlsx",
  ".xlsm",
  ".et",
  ".ods",
  ".csv",
  ".pages",
  ".numbers",
  ".md",
  ".txt",
]);

const WORD_EXTENSIONS = new Set([".doc", ".docx", ".docm", ".dotx", ".wps", ".rtf", ".odt"]);
const PPT_EXTENSIONS = new Set([".ppt", ".pptx", ".pptm", ".dps", ".odp", ".key"]);
const EXCEL_EXTENSIONS = new Set([".xls", ".xlsx", ".xlsm", ".et", ".ods", ".csv"]);
const WPS_NATIVE_EXTENSIONS = new Set([".wps", ".dps", ".et"]);
const MS_OFFICE_EXTENSIONS = new Set([
  ".doc",
  ".docx",
  ".docm",
  ".dotx",
  ".ppt",
  ".pptx",
  ".pptm",
  ".xls",
  ".xlsx",
  ".xlsm",
]);
const TEXT_EXTENSIONS = new Set([".md", ".txt"]);

const SKIP_SCAN_DIRS = new Set([
  "node_modules",
  ".git",
  ".cache",
  ".venv",
  "venv",
  "__pycache__",
  ".Trash",
  "dist",
  "build",
]);

export interface InstalledAppInfo {
  id: ConcreteAppId;
  name: string;
  bundleId: string;
  appPath: string;
  installed: boolean;
}

export interface InstalledAppsSummary {
  wps: InstalledAppInfo;
  word: InstalledAppInfo;
  powerpoint: InstalledAppInfo;
  excel: InstalledAppInfo;
  preview: InstalledAppInfo;
  pages: InstalledAppInfo;
  keynote: InstalledAppInfo;
  numbers: InstalledAppInfo;
  hasOfficeSuite: boolean;
}

interface AppDescriptor {
  id: ConcreteAppId;
  name: string;
  bundleId: string;
  candidatePaths: string[];
}

function getMacAppDescriptors(): AppDescriptor[] {
  return [
    {
      id: "wps",
      name: "WPS Office",
      bundleId: "com.kingsoft.wpsoffice.mac",
      candidatePaths: [
        "/Applications/wpsoffice.app",
        "/Applications/WPS Office.app",
        path.join(os.homedir(), "Applications", "wpsoffice.app"),
        path.join(os.homedir(), "Applications", "WPS Office.app"),
      ],
    },
    {
      id: "word",
      name: "Microsoft Word",
      bundleId: "com.microsoft.Word",
      candidatePaths: ["/Applications/Microsoft Word.app"],
    },
    {
      id: "powerpoint",
      name: "Microsoft PowerPoint",
      bundleId: "com.microsoft.Powerpoint",
      candidatePaths: ["/Applications/Microsoft PowerPoint.app"],
    },
    {
      id: "excel",
      name: "Microsoft Excel",
      bundleId: "com.microsoft.Excel",
      candidatePaths: ["/Applications/Microsoft Excel.app"],
    },
    {
      id: "preview",
      name: "预览 (Preview)",
      bundleId: "com.apple.Preview",
      candidatePaths: ["/System/Applications/Preview.app", "/Applications/Preview.app"],
    },
    {
      id: "pages",
      name: "Pages",
      bundleId: "com.apple.iWork.Pages",
      candidatePaths: ["/Applications/Pages.app"],
    },
    {
      id: "keynote",
      name: "Keynote",
      bundleId: "com.apple.iWork.Keynote",
      candidatePaths: ["/Applications/Keynote.app"],
    },
    {
      id: "numbers",
      name: "Numbers",
      bundleId: "com.apple.iWork.Numbers",
      candidatePaths: ["/Applications/Numbers.app"],
    },
  ];
}

function getWindowsWpsCandidates(): string[] {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  const programFiles = process.env.ProgramFiles || "C:\\Program Files";
  const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";

  const candidates = [
    path.join(localAppData, "Kingsoft", "WPS Office", "ksolaunch.exe"),
    path.join(programFiles, "Kingsoft", "WPS Office", "ksolaunch.exe"),
    path.join(programFilesX86, "Kingsoft", "WPS Office", "ksolaunch.exe"),
  ];

  // Check versioned subdirectories such as %LOCALAPPDATA%\Kingsoft\WPS Office\<ver>\office6\wps.exe
  const wpsBase = path.join(localAppData, "Kingsoft", "WPS Office");
  try {
    if (fs.existsSync(wpsBase)) {
      for (const entry of fs.readdirSync(wpsBase, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          candidates.push(path.join(wpsBase, entry.name, "office6", "wps.exe"));
        }
      }
    }
  } catch {
    // Ignore directory read errors.
  }
  return candidates;
}

function getWindowsOfficeCandidates(exeName: string): string[] {
  const programFiles = process.env.ProgramFiles || "C:\\Program Files";
  const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  return [
    path.join(programFiles, "Microsoft Office", "root", "Office16", exeName),
    path.join(programFilesX86, "Microsoft Office", "root", "Office16", exeName),
    path.join(programFiles, "Microsoft Office", "Office16", exeName),
    path.join(programFilesX86, "Microsoft Office", "Office16", exeName),
    path.join(programFiles, "Microsoft Office", "Office15", exeName),
    path.join(programFilesX86, "Microsoft Office", "Office15", exeName),
  ];
}

function getWindowsAppDescriptors(): AppDescriptor[] {
  return [
    {
      id: "wps",
      name: "WPS Office",
      bundleId: "wps-win",
      candidatePaths: getWindowsWpsCandidates(),
    },
    {
      id: "word",
      name: "Microsoft Word",
      bundleId: "winword",
      candidatePaths: getWindowsOfficeCandidates("WINWORD.EXE"),
    },
    {
      id: "powerpoint",
      name: "Microsoft PowerPoint",
      bundleId: "powerpnt",
      candidatePaths: getWindowsOfficeCandidates("POWERPNT.EXE"),
    },
    {
      id: "excel",
      name: "Microsoft Excel",
      bundleId: "excel",
      candidatePaths: getWindowsOfficeCandidates("EXCEL.EXE"),
    },
    { id: "preview", name: "Preview", bundleId: "", candidatePaths: [] },
    { id: "pages", name: "Pages", bundleId: "", candidatePaths: [] },
    { id: "keynote", name: "Keynote", bundleId: "", candidatePaths: [] },
    { id: "numbers", name: "Numbers", bundleId: "", candidatePaths: [] },
  ];
}

function findInPath(binaries: string[]): string | null {
  const pathEnv = process.env.PATH || "";
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  for (const bin of binaries) {
    for (const dir of dirs) {
      const full = path.join(dir, bin);
      try {
        if (fs.existsSync(full)) return full;
      } catch {
        // Ignore stat errors.
      }
    }
  }
  return null;
}

function getLinuxAppDescriptors(): AppDescriptor[] {
  const wpsBin = findInPath(["wps", "wpspdf", "wpp", "et"]);
  const libreOfficeBin = findInPath(["libreoffice", "soffice"]);
  return [
    {
      id: "wps",
      name: "WPS Office",
      bundleId: "wps-linux",
      candidatePaths: wpsBin ? [wpsBin] : ["/usr/bin/wps", "/opt/kingsoft/wps-office/office6/wps"],
    },
    {
      id: "word",
      name: "LibreOffice Writer",
      bundleId: "libreoffice",
      candidatePaths: libreOfficeBin ? [libreOfficeBin] : ["/usr/bin/libreoffice", "/usr/bin/soffice"],
    },
    {
      id: "powerpoint",
      name: "LibreOffice Impress",
      bundleId: "libreoffice",
      candidatePaths: libreOfficeBin ? [libreOfficeBin] : ["/usr/bin/libreoffice", "/usr/bin/soffice"],
    },
    {
      id: "excel",
      name: "LibreOffice Calc",
      bundleId: "libreoffice",
      candidatePaths: libreOfficeBin ? [libreOfficeBin] : ["/usr/bin/libreoffice", "/usr/bin/soffice"],
    },
    { id: "preview", name: "Preview", bundleId: "", candidatePaths: [] },
    { id: "pages", name: "Pages", bundleId: "", candidatePaths: [] },
    { id: "keynote", name: "Keynote", bundleId: "", candidatePaths: [] },
    { id: "numbers", name: "Numbers", bundleId: "", candidatePaths: [] },
  ];
}

function findExistingPath(candidates: string[]): string | null {
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore permission or stat errors for individual candidate paths.
    }
  }
  return null;
}

export function detectInstalledApps(platform: NodeJS.Platform = process.platform): InstalledAppsSummary {
  const descriptors =
    platform === "darwin"
      ? getMacAppDescriptors()
      : platform === "win32"
        ? getWindowsAppDescriptors()
        : getLinuxAppDescriptors();

  const map = {} as Record<ConcreteAppId, InstalledAppInfo>;

  for (const desc of descriptors) {
    const found = findExistingPath(desc.candidatePaths);
    map[desc.id] = {
      id: desc.id,
      name: desc.name,
      bundleId: desc.bundleId,
      appPath: found ?? desc.candidatePaths[0] ?? "",
      installed: found !== null,
    };
  }

  return {
    ...map,
    hasOfficeSuite: map.word.installed || map.powerpoint.installed || map.excel.installed,
  };
}

export function normalizeFilePath(raw: string): string {
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }

  if (value.startsWith("file://")) {
    try {
      value = fileURLToPath(value);
    } catch {
      // Fallback for unencoded CJK or special characters in file:// URIs.
      let stripped = value.replace(/^file:\/\/localhost/i, "").replace(/^file:\/\//i, "");
      const hashIdx = stripped.indexOf("#");
      if (hashIdx !== -1) stripped = stripped.slice(0, hashIdx);
      const queryIdx = stripped.indexOf("?");
      if (queryIdx !== -1) stripped = stripped.slice(0, queryIdx);
      // Handle Windows file:///C:/... URIs
      if (process.platform === "win32" && /^\/[A-Za-z]:/.test(stripped)) {
        stripped = stripped.slice(1);
      }
      try {
        value = decodeURIComponent(stripped);
      } catch {
        value = stripped;
      }
    }
  }

  if (value === "~") {
    value = os.homedir();
  } else if (value.startsWith("~/") || value.startsWith("~\\")) {
    value = path.join(os.homedir(), value.slice(2));
  }

  return path.resolve(value);
}

export function getDocumentCategory(ext: string): DocumentCategory {
  const lower = ext.toLowerCase();
  if (lower === ".pdf") return "pdf";
  if (WORD_EXTENSIONS.has(lower)) return "word";
  if (PPT_EXTENSIONS.has(lower)) return "ppt";
  if (EXCEL_EXTENSIONS.has(lower)) return "excel";
  if (TEXT_EXTENSIONS.has(lower)) return "text";
  return "other";
}

export interface ResolvedOpenCommand {
  command: string;
  args: string[];
  appId: string;
  appName: string;
  detached: boolean;
}

function getOfficeAppForCategory(
  category: DocumentCategory,
  installed: InstalledAppsSummary,
): InstalledAppInfo | null {
  if (category === "word" && installed.word.installed) return installed.word;
  if (category === "ppt" && installed.powerpoint.installed) return installed.powerpoint;
  if (category === "excel" && installed.excel.installed) return installed.excel;
  return null;
}

function buildPlatformCommand(
  app: InstalledAppInfo | null,
  filePath: string,
  platform: NodeJS.Platform,
): ResolvedOpenCommand {
  if (!app) {
    if (platform === "darwin") {
      return {
        command: "/usr/bin/open",
        args: [filePath],
        appId: "system",
        appName: "系统默认应用",
        detached: false,
      };
    }
    if (platform === "win32") {
      return {
        command: "cmd.exe",
        args: ["/c", "start", "", filePath],
        appId: "system",
        appName: "系统默认应用",
        detached: true,
      };
    }
    return {
      command: "xdg-open",
      args: [filePath],
      appId: "system",
      appName: "系统默认应用",
      detached: true,
    };
  }

  if (platform === "darwin") {
    return {
      command: "/usr/bin/open",
      args: ["-b", app.bundleId, filePath],
      appId: app.id,
      appName: app.name,
      detached: false,
    };
  }

  if (platform === "linux" && app.id === "wps") {
    const ext = path.extname(filePath).toLowerCase();
    const category = getDocumentCategory(ext);
    const preferredBin =
      category === "ppt"
        ? findInPath(["wpp"])
        : category === "excel"
          ? findInPath(["et"])
          : category === "pdf"
            ? findInPath(["wpspdf", "wps"])
            : findInPath(["wps"]);
    return {
      command: preferredBin || app.appPath,
      args: [filePath],
      appId: app.id,
      appName: app.name,
      detached: true,
    };
  }

  return {
    command: app.appPath,
    args: [filePath],
    appId: app.id,
    appName: app.name,
    detached: true,
  };
}

export function resolveOpenArgs(
  filePath: string,
  requestedApp: OpenAppId | undefined,
  defaultApp: DefaultAppPreference,
  installed: InstalledAppsSummary,
  platform: NodeJS.Platform = process.platform,
): ResolvedOpenCommand {
  const effective: OpenAppId = requestedApp ?? defaultApp ?? "auto";
  const ext = path.extname(filePath).toLowerCase();
  const category = getDocumentCategory(ext);

  if (effective === "system") {
    return buildPlatformCommand(null, filePath, platform);
  }

  if (effective === "wps") {
    if (!installed.wps.installed) {
      throw new Error("未检测到 WPS Office，请改用系统默认或其他已安装应用打开。");
    }
    return buildPlatformCommand(installed.wps, filePath, platform);
  }

  if (effective === "office") {
    const officeApp = getOfficeAppForCategory(category, installed);
    if (officeApp) {
      return buildPlatformCommand(officeApp, filePath, platform);
    }
    // Microsoft Office has no dedicated standalone PDF viewer on macOS/Windows.
    if (category === "pdf") {
      if (installed.wps.installed) {
        return buildPlatformCommand(installed.wps, filePath, platform);
      }
      if (platform === "darwin" && installed.preview.installed) {
        return buildPlatformCommand(installed.preview, filePath, platform);
      }
      return buildPlatformCommand(null, filePath, platform);
    }
    if (!installed.hasOfficeSuite) {
      throw new Error("未检测到 Microsoft Office（Word / PowerPoint / Excel），请切换为 WPS Office 或系统默认打开。");
    }
    return buildPlatformCommand(null, filePath, platform);
  }

  if (effective === "auto") {
    if (WPS_NATIVE_EXTENSIONS.has(ext)) {
      return buildPlatformCommand(installed.wps.installed ? installed.wps : null, filePath, platform);
    }

    if (MS_OFFICE_EXTENSIONS.has(ext)) {
      const officeApp = getOfficeAppForCategory(category, installed);
      if (officeApp) return buildPlatformCommand(officeApp, filePath, platform);
      if (installed.wps.installed) return buildPlatformCommand(installed.wps, filePath, platform);
      return buildPlatformCommand(null, filePath, platform);
    }

    if (category === "pdf") {
      if (installed.wps.installed) return buildPlatformCommand(installed.wps, filePath, platform);
      if (platform === "darwin" && installed.preview.installed) {
        return buildPlatformCommand(installed.preview, filePath, platform);
      }
      return buildPlatformCommand(null, filePath, platform);
    }

    return buildPlatformCommand(null, filePath, platform);
  }

  // Explicit single app ID (word, powerpoint, excel, preview, pages, keynote, numbers)
  const explicitApp = installed[effective];
  if (!explicitApp || !explicitApp.installed) {
    throw new Error(`未检测到应用 ${explicitApp?.name ?? effective}，请选择其他已安装的打开方式。`);
  }
  return buildPlatformCommand(explicitApp, filePath, platform);
}

export function validateDocumentFile(rawPath: string): {
  resolvedPath: string;
  ext: string;
  sizeBytes: number;
  mtimeMs: number;
} {
  const resolvedPath = normalizeFilePath(rawPath);
  const ext = path.extname(resolvedPath).toLowerCase();

  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      `不支持直接打开该文件类型（${ext || "无扩展名"}）。仅允许常见文档与表格格式（doc/docx/pdf/ppt/pptx/xls/xlsx/wps/md/txt 等）。`,
    );
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(resolvedPath);
  } catch {
    throw new Error(`文件不存在或无权访问：${resolvedPath}`);
  }

  if (!stat.isFile()) {
    throw new Error(`目标路径不是普通文件：${resolvedPath}`);
  }

  return {
    resolvedPath,
    ext,
    sizeBytes: stat.size,
    mtimeMs: stat.mtimeMs,
  };
}

async function spawnDetached(command: string, args: string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      windowsHide: command.toLowerCase() === "cmd.exe",
    });
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}

export interface LaunchResult {
  ok: boolean;
  path: string;
  appId: string;
  appName: string;
  command?: string;
  commandArgs?: string[];
  dryRun?: boolean;
  error?: string;
}

export async function launchDocument(
  rawPath: string,
  requestedApp: OpenAppId | undefined,
  defaultApp: DefaultAppPreference,
): Promise<LaunchResult> {
  try {
    const { resolvedPath } = validateDocumentFile(rawPath);
    const installed = detectInstalledApps();
    const resolved = resolveOpenArgs(resolvedPath, requestedApp, defaultApp, installed);

    if (process.env.OFFICE_OPENER_DRY_RUN === "1") {
      return {
        ok: true,
        path: resolvedPath,
        appId: resolved.appId,
        appName: resolved.appName,
        command: resolved.command,
        commandArgs: resolved.args,
        dryRun: true,
      };
    }

    if (resolved.detached) {
      await spawnDetached(resolved.command, resolved.args);
    } else {
      await execFileAsync(resolved.command, resolved.args);
    }

    return {
      ok: true,
      path: resolvedPath,
      appId: resolved.appId,
      appName: resolved.appName,
      command: resolved.command,
      commandArgs: resolved.args,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      path: rawPath,
      appId: requestedApp ?? defaultApp,
      appName: "",
      error: message,
    };
  }
}

export async function revealInFinder(rawPath: string): Promise<{
  ok: boolean;
  path: string;
  command?: string;
  commandArgs?: string[];
  dryRun?: boolean;
  error?: string;
}> {
  try {
    const resolvedPath = normalizeFilePath(rawPath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`路径不存在：${resolvedPath}`);
    }

    const platform = process.platform;
    let command = "/usr/bin/open";
    let args = ["-R", resolvedPath];
    let detached = false;

    if (platform === "win32") {
      command = "explorer.exe";
      args = [`/select,${resolvedPath}`];
      detached = true;
    } else if (platform !== "darwin") {
      const dir = fs.statSync(resolvedPath).isDirectory() ? resolvedPath : path.dirname(resolvedPath);
      command = "xdg-open";
      args = [dir];
      detached = true;
    }

    if (process.env.OFFICE_OPENER_DRY_RUN === "1") {
      return { ok: true, path: resolvedPath, command, commandArgs: args, dryRun: true };
    }

    if (detached) {
      await spawnDetached(command, args);
    } else {
      await execFileAsync(command, args);
    }

    return { ok: true, path: resolvedPath, command, commandArgs: args };
  } catch (err) {
    return {
      ok: false,
      path: rawPath,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface ScannedDocument {
  path: string;
  name: string;
  ext: string;
  category: DocumentCategory;
  sizeBytes: number;
  mtimeMs: number;
  relativePath: string;
}

export function scanDirectoryForDocs(
  rawDirPath: string,
  maxDepth = 3,
  maxResults = 100,
): { dirPath: string; files: ScannedDocument[] } {
  const dirPath = normalizeFilePath(rawDirPath);
  let dirStat: fs.Stats;
  try {
    dirStat = fs.statSync(dirPath);
  } catch {
    throw new Error(`目录不存在或无权访问：${dirPath}`);
  }
  if (!dirStat.isDirectory()) {
    throw new Error(`目标路径不是目录：${dirPath}`);
  }

  const results: ScannedDocument[] = [];
  const docExts = new Set([
    ".doc",
    ".docx",
    ".docm",
    ".dotx",
    ".wps",
    ".rtf",
    ".odt",
    ".pdf",
    ".ppt",
    ".pptx",
    ".pptm",
    ".dps",
    ".odp",
    ".key",
    ".xls",
    ".xlsx",
    ".xlsm",
    ".et",
    ".ods",
    ".csv",
    ".pages",
    ".numbers",
  ]);

  function walk(currentDir: string, depth: number) {
    if (results.length >= maxResults) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (results.length >= maxResults) break;
      if (entry.name.startsWith(".") || SKIP_SCAN_DIRS.has(entry.name)) {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (depth < maxDepth) {
          walk(fullPath, depth + 1);
        }
        continue;
      }
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!docExts.has(ext)) continue;

      try {
        const stat = fs.statSync(fullPath);
        results.push({
          path: fullPath,
          name: entry.name,
          ext,
          category: getDocumentCategory(ext),
          sizeBytes: stat.size,
          mtimeMs: stat.mtimeMs,
          relativePath: path.relative(dirPath, fullPath),
        });
      } catch {
        // Skip unreadable files.
      }
    }
  }

  walk(dirPath, 0);
  results.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return { dirPath, files: results };
}
