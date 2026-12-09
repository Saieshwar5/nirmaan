import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso, randomToken, sha256Hex } from "../db/client.js";

const CreateSetupCodeSchema = z.object({
  label: z.string().min(1).max(80).default("desktop"),
  ttlMinutes: z.number().int().min(1).max(60).default(15),
});

const PairSchema = z.object({
  code: z.string().min(6),
  deviceName: z.string().min(1).max(100),
});

export function createAuthRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.post("/setup-code", async (c) => {
    const runtime = c.get("runtime");
    const adminHeader = c.req.header("x-nirmaan-admin-secret");
    if (runtime.adminSecret && adminHeader !== runtime.adminSecret) {
      return c.json({ error: "FORBIDDEN", message: "Invalid admin secret." }, 403);
    }
    const parsed = CreateSetupCodeSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) return badRequest(c, "Invalid setup code request.", parsed.error.flatten());

    const rawCode = `NRM-${randomToken(8).toUpperCase().slice(0, 10)}`;
    const codeHash = await sha256Hex(rawCode);
    const now = nowIso();
    const expiresAt = new Date(Date.now() + parsed.data.ttlMinutes * 60_000).toISOString();

    await runtime.db.run(
      `INSERT INTO setup_codes (code_hash, label, expires_at, created_at) VALUES (?, ?, ?, ?)`,
      [codeHash, parsed.data.label, expiresAt, now],
    );

    return c.json({ code: rawCode, expiresAt, label: parsed.data.label }, 201);
  });

  app.post("/pair", async (c) => {
    const { db } = c.get("runtime");
    const parsed = PairSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid pairing payload.", parsed.error.flatten());

    const codeHash = await sha256Hex(parsed.data.code.trim());
    const row = await db.first<{ code_hash: string; expires_at: string; used_at: string | null }>(
      "SELECT code_hash, expires_at, used_at FROM setup_codes WHERE code_hash = ?",
      [codeHash],
    );

    if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
      return c.json({ error: "INVALID_SETUP_CODE", message: "Setup code is invalid, used, or expired." }, 401);
    }

    const deviceId = newId("dev");
    const rawToken = `nrm_dev_${randomToken(32)}`;
    const tokenHash = await sha256Hex(rawToken);
    const now = nowIso();

    await db.batch([
      { sql: "UPDATE setup_codes SET used_at = ? WHERE code_hash = ?", params: [now, codeHash] },
      {
        sql: `INSERT INTO devices (id, name, token_hash, last_seen_at, created_at) VALUES (?, ?, ?, ?, ?)`,
        params: [deviceId, parsed.data.deviceName, tokenHash, now, now],
      },
      activityStmt({
        id: newId("act"),
        tier: "p1_digest",
        eventType: "device.paired",
        summary: `Paired device "${parsed.data.deviceName}"`,
        data: { deviceId },
        createdAt: now,
      }),
    ]);

    return c.json({ deviceId, deviceName: parsed.data.deviceName, token: rawToken }, 201);
  });

  app.get("/devices", async (c) => {
    const { db } = c.get("runtime");
    const devices = await db.all(
      "SELECT id, name, last_seen_at, revoked_at, created_at FROM devices ORDER BY created_at DESC",
    );
    return c.json({ devices });
  });

  app.post("/devices/:id/revoke", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const now = nowIso();
    await db.batch([
      { sql: "UPDATE devices SET revoked_at = ? WHERE id = ?", params: [now, id] },
      activityStmt({
        id: newId("act"),
        tier: "p0_urgent",
        eventType: "device.revoked",
        summary: `Revoked device ${id}`,
        data: { deviceId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ ok: true, id, revokedAt: now });
  });

  return app;
}
