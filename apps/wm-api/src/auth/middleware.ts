import type { Context, MiddlewareHandler } from "hono";
import { sha256Hex, type DbClient } from "../db/client.js";

export interface WmRuntimeEnv {
  db: DbClient;
  adminSecret?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  r2PublicBaseUrl?: string;
  artifactsBucket?: R2Bucket;
  backupBucket?: R2Bucket;
}

export type WmAppVariables = {
  runtime: WmRuntimeEnv;
  deviceId: string;
};

export function createAuthMiddleware(): MiddlewareHandler<{ Variables: WmAppVariables }> {
  return async (c, next) => {
    const reqPath = c.req.path;
    if (
      reqPath === "/health" ||
      reqPath === "/auth/pair" ||
      reqPath === "/auth/setup-code" ||
      reqPath === "/webhooks/telegram"
    ) {
      await next();
      return;
    }

    const authHeader = c.req.header("authorization") ?? "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match?.[1]) {
      return c.json({ error: "UNAUTHORIZED", message: "Missing Bearer device token." }, 401);
    }

    const tokenHash = await sha256Hex(match[1]);
    const { db } = c.get("runtime");
    const device = await db.first<{ id: string; revoked_at: string | null }>(
      "SELECT id, revoked_at FROM devices WHERE token_hash = ?",
      [tokenHash],
    );

    if (!device || device.revoked_at) {
      return c.json({ error: "UNAUTHORIZED", message: "Invalid or revoked device token." }, 401);
    }

    c.set("deviceId", device.id);
    await db.run("UPDATE devices SET last_seen_at = ? WHERE id = ?", [
      new Date().toISOString(),
      device.id,
    ]);
    await next();
  };
}

/**
 * Idempotency-Key deduplication middleware for safe offline-outbox retries.
 */
export function createIdempotencyMiddleware(): MiddlewareHandler<{ Variables: WmAppVariables }> {
  return async (c, next) => {
    const method = c.req.method.toUpperCase();
    const key = c.req.header("idempotency-key");
    if (!key || !["POST", "PUT", "PATCH"].includes(method)) {
      await next();
      return;
    }

    const { db } = c.get("runtime");
    const rawBody = await c.req.raw.clone().text();
    const requestHash = await sha256Hex(`${method}:${c.req.path}:${rawBody}`);

    const existing = await db.first<{
      request_hash: string;
      status_code: number;
      response_json: string;
    }>("SELECT request_hash, status_code, response_json FROM idempotency_keys WHERE key = ?", [key]);

    if (existing) {
      if (existing.request_hash !== requestHash) {
        return c.json(
          { error: "IDEMPOTENCY_CONFLICT", message: "Idempotency-Key reused with different payload." },
          409,
        );
      }
      return c.body(existing.response_json, existing.status_code as 200, {
        "content-type": "application/json",
        "x-idempotent-replay": "true",
      });
    }

    await next();

    if (c.res.status >= 200 && c.res.status < 300) {
      const responseText = await c.res.clone().text();
      await db.run(
        `INSERT OR IGNORE INTO idempotency_keys (key, request_hash, status_code, response_json, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [key, requestHash, c.res.status, responseText, new Date().toISOString()],
      );
    }
  };
}

export function activityStmt(params: {
  id: string;
  productId?: string | null;
  stageId?: string | null;
  roundId?: string | null;
  agentId?: string | null;
  tier?: "p0_urgent" | "p1_digest" | "p2_silent";
  eventType: string;
  summary: string;
  data?: Record<string, unknown>;
  createdAt: string;
}) {
  return {
    sql: `INSERT INTO activity (id, product_id, stage_id, round_id, agent_id, tier, event_type, summary, data_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    params: [
      params.id,
      params.productId ?? null,
      params.stageId ?? null,
      params.roundId ?? null,
      params.agentId ?? null,
      params.tier ?? "p2_silent",
      params.eventType,
      params.summary,
      JSON.stringify(params.data ?? {}),
      params.createdAt,
    ],
  };
}

export function badRequest(c: Context, message: string, details?: unknown) {
  return c.json({ error: "BAD_REQUEST", message, details }, 400);
}
