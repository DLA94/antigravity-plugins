import fs from "node:fs";
import path from "node:path";
import type { DefaultAppPreference, DocumentCategory } from "./apps.js";

export interface PreferencesData {
  defaultApp: DefaultAppPreference;
}

export interface RecentDocumentRecord {
  path: string;
  label: string;
  description?: string;
  ext: string;
  category: DocumentCategory;
  sizeBytes?: number;
  lastUsedAt: number;
  lastOpenedWith?: string;
}

const VALID_DEFAULT_APPS = new Set<DefaultAppPreference>(["auto", "wps", "office", "system"]);
const MAX_RECENT_ITEMS = 50;

export class PluginStorage {
  private readonly dataDir: string;
  private readonly prefsPath: string;
  private readonly recentPath: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    this.prefsPath = path.join(dataDir, "preferences.json");
    this.recentPath = path.join(dataDir, "recent.json");
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  getDataDir(): string {
    return this.dataDir;
  }

  getPreferences(): PreferencesData {
    try {
      if (!fs.existsSync(this.prefsPath)) {
        return { defaultApp: "auto" };
      }
      const raw = JSON.parse(fs.readFileSync(this.prefsPath, "utf8")) as Partial<PreferencesData>;
      if (raw.defaultApp && VALID_DEFAULT_APPS.has(raw.defaultApp)) {
        return { defaultApp: raw.defaultApp };
      }
    } catch {
      // Fallback to defaults if preferences file is unreadable or corrupt.
    }
    return { defaultApp: "auto" };
  }

  setDefaultApp(defaultApp: DefaultAppPreference): PreferencesData {
    const next: PreferencesData = { defaultApp };
    this.writeJsonAtomic(this.prefsPath, next);
    return next;
  }

  getRecentDocuments(): RecentDocumentRecord[] {
    try {
      if (!fs.existsSync(this.recentPath)) {
        return [];
      }
      const raw = JSON.parse(fs.readFileSync(this.recentPath, "utf8"));
      if (!Array.isArray(raw)) return [];
      return raw.filter(
        (item): item is RecentDocumentRecord =>
          Boolean(item) && typeof item.path === "string" && typeof item.label === "string",
      );
    } catch {
      return [];
    }
  }

  upsertRecentDocuments(entries: RecentDocumentRecord[]): RecentDocumentRecord[] {
    const existing = this.getRecentDocuments();
    const byPath = new Map<string, RecentDocumentRecord>();
    for (const item of existing) {
      byPath.set(item.path, item);
    }
    for (const entry of entries) {
      const prev = byPath.get(entry.path);
      byPath.set(entry.path, {
        ...prev,
        ...entry,
        description: entry.description ?? prev?.description,
        lastOpenedWith: entry.lastOpenedWith ?? prev?.lastOpenedWith,
      });
    }
    const sorted = Array.from(byPath.values())
      .sort((a, b) => b.lastUsedAt - a.lastUsedAt)
      .slice(0, MAX_RECENT_ITEMS);
    this.writeJsonAtomic(this.recentPath, sorted);
    return sorted;
  }

  private writeJsonAtomic(filePath: string, data: unknown): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, filePath);
  }
}
