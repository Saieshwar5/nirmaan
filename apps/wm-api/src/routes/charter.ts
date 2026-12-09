import { AutonomyPresetSchema, GateOverrideMapSchema } from "@nirmaan/shared";
import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso } from "../db/client.js";

const UpdateCharterSchema = z.object({
  autonomyPreset: AutonomyPresetSchema.optional(),
  globalPaused: z.boolean().optional(),
  gateOverrides: GateOverrideMapSchema.optional(),
  minNetMarginPct: z.number().min(0).max(95).optional(),
  maxCapitalPerProductInr: z.number().min(0).optional(),
  minRoasFloor: z.number().min(0).optional(),
  maxPriceDriftPct: z.number().min(0).max(50).optional(),
  dailyComputeCapInr: z.number().min(0).optional(),
  monthlyComputeCapInr: z.number().min(0).optional(),
  dailyAdSpendCapInr: z.number().min(0).optional(),
  maxVendorFollowUpsPerDay: z.number().int().min(0).max(20).optional(),
  stallTimeoutMinutes: z.number().int().min(5).max(240).optional(),
  maxEngineeringFixCycles: z.number().int().min(1).max(10).optional(),
  forbiddenCategories: z.array(z.string()).optional(),
  focusCategories: z.array(z.string()).optional(),
  brandVoice: z.string().optional(),
});

const DirectiveInputSchema = z.object({
  text: z.string().min(3).max(2000),
  proposedCharterDiff: z.record(z.string(), z.unknown()).default({}),
});

const UpdateScheduleSchema = z.object({
  enabled: z.boolean().optional(),
  cronExpr: z.string().min(5).max(64).optional(),
});

export function mapCharterRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    autonomyPreset: String(row.autonomy_preset),
    globalPaused: Boolean(row.global_paused),
    gateOverrides: JSON.parse(String(row.gate_overrides_json ?? "{}")),
    minNetMarginPct: Number(row.min_net_margin_pct),
    maxCapitalPerProductInr: Number(row.max_capital_per_product_inr),
    minRoasFloor: Number(row.min_roas_floor),
    maxPriceDriftPct: Number(row.max_price_drift_pct),
    dailyComputeCapInr: Number(row.daily_compute_cap_inr),
    monthlyComputeCapInr: Number(row.monthly_compute_cap_inr),
    dailyAdSpendCapInr: Number(row.daily_ad_spend_cap_inr),
    maxVendorFollowUpsPerDay: Number(row.max_vendor_follow_ups_per_day),
    stallTimeoutMinutes: Number(row.stall_timeout_minutes),
    maxEngineeringFixCycles: Number(row.max_engineering_fix_cycles),
    forbiddenCategories: JSON.parse(String(row.forbidden_categories_json ?? "[]")),
    focusCategories: JSON.parse(String(row.focus_categories_json ?? "[]")),
    brandVoice: String(row.brand_voice),
    currency: String(row.currency),
    version: Number(row.version),
    updatedAt: String(row.updated_at),
  };
}

export function createCharterRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.get("/charter", async (c) => {
    const { db } = c.get("runtime");
    const row = await db.first("SELECT * FROM company_charter WHERE id = 'charter_default'");
    if (!row) return c.json({ error: "NOT_FOUND" }, 404);
    return c.json({ charter: mapCharterRow(row) });
  });

  app.put("/charter", async (c) => {
    const { db } = c.get("runtime");
    const parsed = UpdateCharterSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid charter update.", parsed.error.flatten());

    const row = await db.first("SELECT * FROM company_charter WHERE id = 'charter_default'");
    if (!row) return c.json({ error: "NOT_FOUND" }, 404);
    const cur = mapCharterRow(row);
    const next = { ...cur, ...parsed.data };
    const now = nowIso();

    await db.batch([
      {
        sql: `UPDATE company_charter SET
          autonomy_preset = ?, global_paused = ?, gate_overrides_json = ?,
          min_net_margin_pct = ?, max_capital_per_product_inr = ?, min_roas_floor = ?,
          max_price_drift_pct = ?, daily_compute_cap_inr = ?, monthly_compute_cap_inr = ?,
          daily_ad_spend_cap_inr = ?, max_vendor_follow_ups_per_day = ?,
          stall_timeout_minutes = ?, max_engineering_fix_cycles = ?,
          forbidden_categories_json = ?, focus_categories_json = ?, brand_voice = ?,
          version = version + 1, updated_at = ?
          WHERE id = 'charter_default'`,
        params: [
          next.autonomyPreset,
          next.globalPaused ? 1 : 0,
          JSON.stringify(next.gateOverrides),
          next.minNetMarginPct,
          next.maxCapitalPerProductInr,
          next.minRoasFloor,
          next.maxPriceDriftPct,
          next.dailyComputeCapInr,
          next.monthlyComputeCapInr,
          next.dailyAdSpendCapInr,
          next.maxVendorFollowUpsPerDay,
          next.stallTimeoutMinutes,
          next.maxEngineeringFixCycles,
          JSON.stringify(next.forbiddenCategories),
          JSON.stringify(next.focusCategories),
          next.brandVoice,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        tier: "p1_digest",
        eventType: "charter.updated",
        summary: `Updated Company Charter (preset=${next.autonomyPreset}, paused=${next.globalPaused})`,
        data: parsed.data as Record<string, unknown>,
        createdAt: now,
      }),
    ]);

    const updated = await db.first("SELECT * FROM company_charter WHERE id = 'charter_default'");
    return c.json({ charter: mapCharterRow(updated!) });
  });

  app.get("/directives", async (c) => {
    const { db } = c.get("runtime");
    const rows = await db.all(
      "SELECT * FROM directives WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 30",
    );
    return c.json({ directives: rows });
  });

  app.post("/directives", async (c) => {
    const { db } = c.get("runtime");
    const parsed = DirectiveInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid directive.", parsed.error.flatten());

    const id = newId("dir");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO directives (id, text, proposed_charter_diff_json, status, created_at, updated_at)
              VALUES (?, ?, ?, 'active', ?, ?)`,
        params: [id, parsed.data.text, JSON.stringify(parsed.data.proposedCharterDiff), now, now],
      },
      activityStmt({
        id: newId("act"),
        tier: "p1_digest",
        eventType: "directive.issued",
        summary: `Founder Directive: "${parsed.data.text.slice(0, 120)}"`,
        data: { directiveId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, text: parsed.data.text, status: "active", createdAt: now }, 201);
  });

  app.get("/schedules", async (c) => {
    const { db } = c.get("runtime");
    const rows = await db.all("SELECT * FROM triggers_schedules WHERE deleted_at IS NULL ORDER BY id ASC");
    return c.json({
      schedules: rows.map((r) => ({
        id: r.id,
        key: r.key,
        label: r.label,
        agentId: r.agent_id,
        cronExpr: r.cron_expr,
        enabled: Boolean(r.enabled),
        lastRunAt: r.last_run_at,
        nextRunAt: r.next_run_at,
      })),
    });
  });

  app.patch("/schedules/:id", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const parsed = UpdateScheduleSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid schedule update.", parsed.error.flatten());
    const row = await db.first("SELECT * FROM triggers_schedules WHERE id = ?", [id]);
    if (!row) return c.json({ error: "NOT_FOUND" }, 404);

    const enabled = parsed.data.enabled ?? Boolean(row.enabled);
    const cronExpr = parsed.data.cronExpr ?? String(row.cron_expr);
    const now = nowIso();
    await db.batch([
      {
        sql: "UPDATE triggers_schedules SET enabled = ?, cron_expr = ?, version = version + 1, updated_at = ? WHERE id = ?",
        params: [enabled ? 1 : 0, cronExpr, now, id],
      },
      activityStmt({
        id: newId("act"),
        agentId: String(row.agent_id),
        eventType: "schedule.updated",
        summary: `Schedule "${String(row.label)}" ${enabled ? "enabled" : "disabled"} (${cronExpr})`,
        createdAt: now,
      }),
    ]);
    return c.json({ id, enabled, cronExpr });
  });

  app.post("/schedules/:id/run-now", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const row = await db.first<{ id: string; label: string; agent_id: string }>(
      "SELECT id, label, agent_id FROM triggers_schedules WHERE id = ?",
      [id],
    );
    if (!row) return c.json({ error: "NOT_FOUND" }, 404);

    const taskId = newId("tsk");
    const now = nowIso();
    await db.batch([
      { sql: "UPDATE triggers_schedules SET last_run_at = ?, updated_at = ? WHERE id = ?", params: [now, now, id] },
      {
        sql: `INSERT INTO tasks (id, agent_id, title, instruction, status, computer_provider, actor_type, actor_id, created_at, updated_at)
              VALUES (?, ?, ?, ?, 'queued', 'e2b_desktop', 'founder', 'founder', ?, ?)`,
        params: [taskId, row.agent_id, `Manual run: ${row.label}`, `Run schedule ${row.id} on demand.`, now, now],
      },
      activityStmt({
        id: newId("act"),
        agentId: row.agent_id,
        tier: "p2_silent",
        eventType: "schedule.run_now",
        summary: `Queued manual run for "${row.label}"`,
        data: { scheduleId: id, taskId },
        createdAt: now,
      }),
    ]);
    return c.json({ scheduleId: id, taskId, queuedAt: now }, 201);
  });

  return app;
}
