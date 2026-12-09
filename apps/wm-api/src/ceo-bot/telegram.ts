import { Hono } from "hono";
import { activityStmt, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso } from "../db/client.js";
import { buildExecutiveDigest } from "../orchestrator/index.js";

interface TelegramUpdate {
  callback_query?: {
    id: string;
    data?: string;
    from?: { id: number };
  };
  message?: {
    chat?: { id: number };
    text?: string;
  };
}

/**
 * Telegram CEO Bot webhook: executes 1-tap inline P0 approvals, Global Pause,
 * and /digest requests directly against the Cloud WM even while laptop sleeps.
 */
export function createTelegramBotRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.post("/telegram", async (c) => {
    const runtime = c.get("runtime");
    const { db } = runtime;
    const update = (await c.req.json().catch(() => ({}))) as TelegramUpdate;
    const now = nowIso();

    if (update.callback_query?.data) {
      const [verb, targetId] = update.callback_query.data.split(":");
      if (verb === "approve_action" && targetId) {
        await db.batch([
          { sql: "UPDATE actions SET status = 'approved', decided_at = ?, updated_at = ? WHERE id = ? AND status = 'pending'", params: [now, now, targetId] },
          activityStmt({
            id: newId("act"),
            tier: "p1_digest",
            eventType: "ceo_bot.action_approved",
            summary: `Approved action ${targetId} via Telegram CEO Bot`,
            createdAt: now,
          }),
        ]);
        return c.json({ ok: true, handled: "approve_action", targetId });
      }
      if (verb === "reject_action" && targetId) {
        await db.batch([
          { sql: "UPDATE actions SET status = 'rejected', decided_at = ?, updated_at = ? WHERE id = ? AND status = 'pending'", params: [now, now, targetId] },
          activityStmt({
            id: newId("act"),
            tier: "p1_digest",
            eventType: "ceo_bot.action_rejected",
            summary: `Rejected action ${targetId} via Telegram CEO Bot`,
            createdAt: now,
          }),
        ]);
        return c.json({ ok: true, handled: "reject_action", targetId });
      }
      if (verb === "approve_consult" && targetId) {
        await db.run("UPDATE consults SET status = 'approved', decided_at = ?, updated_at = ? WHERE id = ?", [now, now, targetId]);
        return c.json({ ok: true, handled: "approve_consult", targetId });
      }
    }

    const text = update.message?.text?.trim() ?? "";
    if (text === "/pause") {
      await db.run("UPDATE company_charter SET global_paused = 1, updated_at = ? WHERE id = 'charter_default'", [now]);
      return c.json({ ok: true, reply: "Global Pause enabled. All autonomous runs halted." });
    }
    if (text === "/resume") {
      await db.run("UPDATE company_charter SET global_paused = 0, updated_at = ? WHERE id = 'charter_default'", [now]);
      return c.json({ ok: true, reply: "Global Pause cleared. Autonomous schedules resumed." });
    }
    if (text === "/digest") {
      const digest = await buildExecutiveDigest(runtime);
      return c.json({ ok: true, reply: digest });
    }

    return c.json({ ok: true, ignored: true });
  });

  return app;
}
