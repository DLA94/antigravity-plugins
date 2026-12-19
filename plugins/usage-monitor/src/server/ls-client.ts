export interface LsConversationMeta {
  id: string;
  title?: string;
  runState?: "running" | "idle";
  updateTimeMs?: number;
}

interface RawConversationItem {
  id?: string;
  annotations?: {
    title?: string;
  };
  state?: {
    summary?: string;
    runState?: string;
    updateTime?: string;
  };
}

const CACHE_TTL_MS = 5_000;
const REQUEST_TIMEOUT_MS = 800;

/**
 * Optionally enriches local transcript metadata via the documented
 * Antigravity ConversationService when LS environment variables are present.
 */
export class LsMetadataClient {
  private cachedAt = 0;
  private cachedMap = new Map<string, LsConversationMeta>();
  private inFlight: Promise<Map<string, LsConversationMeta>> | null = null;

  getCachedMetadataMap(): Map<string, LsConversationMeta> {
    return this.cachedMap;
  }

  async getMetadataMap(): Promise<Map<string, LsConversationMeta>> {
    const lsAddress = process.env.ANTIGRAVITY_LS_ADDRESS?.trim();
    const csrfToken = process.env.ANTIGRAVITY_CSRF_TOKEN?.trim();
    if (!lsAddress || !csrfToken) {
      return this.cachedMap;
    }

    const now = Date.now();
    if (now - this.cachedAt < CACHE_TTL_MS) {
      return this.cachedMap;
    }

    if (this.inFlight) {
      return this.inFlight;
    }

    this.inFlight = this.fetchConversations(lsAddress, csrfToken)
      .then((map) => {
        this.cachedMap = map;
        this.cachedAt = Date.now();
        return map;
      })
      .catch(() => {
        this.cachedAt = Date.now();
        return this.cachedMap;
      })
      .finally(() => {
        this.inFlight = null;
      });

    return this.inFlight;
  }

  private async fetchConversations(
    lsAddress: string,
    csrfToken: string,
  ): Promise<Map<string, LsConversationMeta>> {
    const url = `http://${lsAddress}/product.v1.ConversationService/ListConversations`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Connect-Protocol-Version": "1",
        "x-antigravity-csrf-token": csrfToken,
      },
      body: JSON.stringify({ pageSize: 100, includeArchived: false }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      return this.cachedMap;
    }

    const payload = (await res.json()) as { conversations?: RawConversationItem[] };
    const next = new Map<string, LsConversationMeta>();
    for (const item of payload.conversations || []) {
      if (!item?.id) continue;
      const title = item.annotations?.title?.trim() || item.state?.summary?.trim() || undefined;
      const rawRunState = item.state?.runState;
      const runState: "running" | "idle" | undefined =
        rawRunState === "RUN_STATE_RUNNING"
          ? "running"
          : rawRunState === "RUN_STATE_IDLE"
            ? "idle"
            : undefined;
      const updateTimeMs = item.state?.updateTime ? Date.parse(item.state.updateTime) : undefined;
      next.set(item.id, {
        id: item.id,
        title,
        runState,
        updateTimeMs: Number.isFinite(updateTimeMs) ? updateTimeMs : undefined,
      });
    }
    return next;
  }
}
