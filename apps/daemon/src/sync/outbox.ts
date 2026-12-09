import type { LocalDaemonDb } from "../storage/local-db.js";

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export interface OutboxFlushResult {
  delivered: number;
  failed: number;
  remaining: number;
  online: boolean;
}

/**
 * Resilient offline-first outbox flusher.
 * Every write carries its stable Idempotency-Key so retries never duplicate records.
 */
export class OutboxSyncManager {
  private readonly db: LocalDaemonDb;
  private wmBaseUrl: string;
  private deviceToken: string;
  private readonly fetchImpl: FetchFn;
  private online = true;

  constructor(opts: {
    db: LocalDaemonDb;
    wmBaseUrl: string;
    deviceToken: string;
    fetchImpl?: FetchFn;
  }) {
    this.db = opts.db;
    this.wmBaseUrl = opts.wmBaseUrl.replace(/\/$/, "");
    this.deviceToken = opts.deviceToken;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  configure(wmBaseUrl: string, deviceToken: string): void {
    this.wmBaseUrl = wmBaseUrl.replace(/\/$/, "");
    this.deviceToken = deviceToken;
  }

  isOnline(): boolean {
    return this.online;
  }

  async flushNow(): Promise<OutboxFlushResult> {
    if (!this.wmBaseUrl || !this.deviceToken) {
      return { delivered: 0, failed: 0, remaining: this.db.countPendingOutbox(), online: false };
    }
    const items = this.db.listDueOutbox();
    let delivered = 0;
    let failed = 0;

    for (const item of items) {
      try {
        const res = await this.fetchImpl(`${this.wmBaseUrl}${item.path}`, {
          method: item.method,
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${this.deviceToken}`,
            "idempotency-key": item.idempotencyKey,
          },
          body: item.bodyJson,
        });

        if (res.ok || res.status === 409) {
          this.db.markOutboxDelivered(item.id);
          delivered++;
          this.online = true;
        } else {
          const text = await res.text().catch(() => `HTTP ${res.status}`);
          this.db.markOutboxFailed(item.id, text, item.attempts);
          failed++;
        }
      } catch (err) {
        this.online = false;
        this.db.markOutboxFailed(item.id, err instanceof Error ? err.message : String(err), item.attempts);
        failed++;
        break;
      }
    }

    return {
      delivered,
      failed,
      remaining: this.db.countPendingOutbox(),
      online: this.online,
    };
  }
}
