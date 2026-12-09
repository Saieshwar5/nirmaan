import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

export interface OutboxEntry {
  id: string;
  idempotencyKey: string;
  method: "POST" | "PUT" | "PATCH";
  path: string;
  bodyJson: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export class LocalDaemonDb {
  private readonly db: InstanceType<typeof import("node:sqlite").DatabaseSync>;

  constructor(dbPath: string) {
    if (dbPath !== ":memory:") {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    const req = createRequire(import.meta.url);
    const { DatabaseSync } = req("node:sqlite") as typeof import("node:sqlite");
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS outbox (
        id TEXT PRIMARY KEY,
        idempotency_key TEXT NOT NULL UNIQUE,
        method TEXT NOT NULL,
        path TEXT NOT NULL,
        body_json TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        next_retry_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS kv_cache (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS run_checkpoints (
        task_id TEXT PRIMARY KEY,
        harness TEXT NOT NULL,
        step_count INTEGER NOT NULL DEFAULT 0,
        summary TEXT NOT NULL DEFAULT '',
        artifacts_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
      );
    `);
  }

  enqueueOutbox(method: "POST" | "PUT" | "PATCH", apiPath: string, body: unknown, idempotencyKey?: string): OutboxEntry {
    const id = `obx_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
    const key = idempotencyKey ?? `idem_${crypto.randomBytes(12).toString("hex")}`;
    const now = new Date().toISOString();
    const bodyJson = JSON.stringify(body ?? {});
    this.db
      .prepare(
        `INSERT OR IGNORE INTO outbox (id, idempotency_key, method, path, body_json, attempts, next_retry_at, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .run(id, key, method, apiPath, bodyJson, now, now);
    return { id, idempotencyKey: key, method, path: apiPath, bodyJson, attempts: 0, lastError: null, createdAt: now };
  }

  listDueOutbox(nowIso = new Date().toISOString()): OutboxEntry[] {
    const rows = this.db
      .prepare("SELECT * FROM outbox WHERE next_retry_at <= ? ORDER BY created_at ASC LIMIT 50")
      .all(nowIso) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      idempotencyKey: String(r.idempotency_key),
      method: String(r.method) as "POST" | "PUT" | "PATCH",
      path: String(r.path),
      bodyJson: String(r.body_json),
      attempts: Number(r.attempts),
      lastError: r.last_error ? String(r.last_error) : null,
      createdAt: String(r.created_at),
    }));
  }

  countPendingOutbox(): number {
    const row = this.db.prepare("SELECT COUNT(*) AS cnt FROM outbox").get() as { cnt: number };
    return Number(row.cnt ?? 0);
  }

  markOutboxDelivered(id: string): void {
    this.db.prepare("DELETE FROM outbox WHERE id = ?").run(id);
  }

  markOutboxFailed(id: string, errMsg: string, attempts: number): void {
    const backoffMs = Math.min(300_000, 2000 * Math.pow(2, attempts));
    const nextRetry = new Date(Date.now() + backoffMs).toISOString();
    this.db
      .prepare("UPDATE outbox SET attempts = ?, last_error = ?, next_retry_at = ? WHERE id = ?")
      .run(attempts + 1, errMsg.slice(0, 500), nextRetry, id);
  }

  saveCheckpoint(taskId: string, harness: string, stepCount: number, summary: string, artifacts: string[]): void {
    this.db
      .prepare(
        `INSERT INTO run_checkpoints (task_id, harness, step_count, summary, artifacts_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(task_id) DO UPDATE SET harness=excluded.harness, step_count=excluded.step_count, summary=excluded.summary, artifacts_json=excluded.artifacts_json, updated_at=excluded.updated_at`,
      )
      .run(taskId, harness, stepCount, summary, JSON.stringify(artifacts), new Date().toISOString());
  }

  getCheckpoint(taskId: string): { harness: string; stepCount: number; summary: string; artifacts: string[] } | null {
    const row = this.db.prepare("SELECT * FROM run_checkpoints WHERE task_id = ?").get(taskId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      harness: String(row.harness),
      stepCount: Number(row.step_count),
      summary: String(row.summary),
      artifacts: JSON.parse(String(row.artifacts_json ?? "[]")),
    };
  }

  setCache(key: string, value: unknown): void {
    this.db
      .prepare(
        `INSERT INTO kv_cache (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at`,
      )
      .run(key, JSON.stringify(value), new Date().toISOString());
  }

  getCache<T>(key: string): T | null {
    const row = this.db.prepare("SELECT value_json FROM kv_cache WHERE key = ?").get(key) as { value_json: string } | undefined;
    return row ? (JSON.parse(row.value_json) as T) : null;
  }
}
