import crypto from "node:crypto";
import { createRequire } from "node:module";

export interface SqlStatement {
  sql: string;
  params?: unknown[];
}

export interface DbClient {
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  batch(statements: SqlStatement[]): Promise<void>;
  execRaw(sql: string): Promise<void>;
}

/**
 * Cloudflare D1 adapter using D1's atomic batch() API.
 */
export function createD1Client(db: D1Database): DbClient {
  return {
    async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const res = await db.prepare(sql).bind(...params).all<T>();
      return res.results ?? [];
    },
    async first<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const res = await db.prepare(sql).bind(...params).first<T>();
      return res ?? null;
    },
    async run(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
      const res = await db.prepare(sql).bind(...params).run();
      return { changes: res.meta?.changes ?? 0 };
    },
    async batch(statements: SqlStatement[]): Promise<void> {
      if (statements.length === 0) return;
      const prepared = statements.map((s) => db.prepare(s.sql).bind(...(s.params ?? [])));
      await db.batch(prepared);
    },
    async execRaw(sql: string): Promise<void> {
      await db.exec(sql);
    },
  };
}

/**
 * Node 22 built-in SQLite adapter (used for local dev and real Vitest integration tests).
 */
export async function createNodeSqliteClient(filePath: string): Promise<DbClient> {
  const req = createRequire(import.meta.url);
  const { DatabaseSync } = req("node:sqlite") as typeof import("node:sqlite");
  const sqlite = new DatabaseSync(filePath);
  sqlite.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  return {
    async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = sqlite.prepare(sql);
      return stmt.all(...(params as never[])) as T[];
    },
    async first<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = sqlite.prepare(sql);
      const row = stmt.get(...(params as never[])) as T | undefined;
      return row ?? null;
    },
    async run(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
      const stmt = sqlite.prepare(sql);
      const res = stmt.run(...(params as never[]));
      return { changes: Number(res.changes ?? 0) };
    },
    async batch(statements: SqlStatement[]): Promise<void> {
      if (statements.length === 0) return;
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        for (const s of statements) {
          const stmt = sqlite.prepare(s.sql);
          stmt.run(...((s.params ?? []) as never[]));
        }
        sqlite.exec("COMMIT");
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
    async execRaw(sql: string): Promise<void> {
      sqlite.exec(sql);
    },
  };
}

export function newId(prefix: string): string {
  const ts = Date.now().toString(36).padStart(9, "0");
  const rand = crypto.randomBytes(6).toString("hex");
  return `${prefix}_${ts}${rand}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function randomToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("base64url");
}
