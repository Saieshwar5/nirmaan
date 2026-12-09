import {
  AgentIdSchema,
  AsyncTaskStatusSchema,
  ComputerProviderKindSchema,
  ConstraintScopeSchema,
  JumpInTargetSchema,
  StallReasonSchema,
} from "@nirmaan/shared";
import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso } from "../db/client.js";

const CreateTaskSchema = z.object({
  productId: z.string().nullable().optional(),
  stageId: z.string().nullable().optional(),
  roundId: z.string().nullable().optional(),
  agentId: AgentIdSchema,
  title: z.string().min(1).max(200),
  instruction: z.string().default(""),
  computerProvider: ComputerProviderKindSchema.default("e2b_desktop"),
});

const UpdateTaskSchema = z.object({
  status: AsyncTaskStatusSchema.optional(),
  progressPct: z.number().int().min(0).max(100).optional(),
  latestMilestone: z.string().optional(),
  costInr: z.number().min(0).optional(),
  harnessUsed: z.string().nullable().optional(),
});

const CreateConstraintSchema = z.object({
  productId: z.string().min(1),
  stageId: z.string().nullable().optional(),
  artifactId: z.string().nullable().optional(),
  scope: ConstraintScopeSchema,
  targetKey: z.string().min(1),
  lockedValue: z.unknown(),
  note: z.string().default(""),
});

const CreateStallSchema = z.object({
  productId: z.string().min(1),
  stageId: z.string().nullable().optional(),
  taskId: z.string().nullable().optional(),
  agentId: AgentIdSchema,
  reason: StallReasonSchema,
  blockerSummary: z.string().min(3),
  attemptedFixes: z.array(z.string()).default([]),
  proposedOptions: z.array(z.string()).default([]),
  jumpIn: JumpInTargetSchema,
});

const CreateAnnotationSchema = z.object({
  productId: z.string().min(1),
  artifactId: z.string().min(1),
  targetType: z.enum(["cad_3d", "image_2d", "report_text", "sheet_cell"]),
  anchor: z.record(z.string(), z.unknown()),
  comment: z.string().min(1),
});

export function createRelayRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.get("/tasks", async (c) => {
    const { db } = c.get("runtime");
    const agentId = c.req.query("agentId");
    const rows = agentId
      ? await db.all("SELECT * FROM tasks WHERE agent_id = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100", [agentId])
      : await db.all("SELECT * FROM tasks WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 100");
    return c.json({ tasks: rows });
  });

  app.post("/tasks", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateTaskSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid task payload.", parsed.error.flatten());
    const id = newId("tsk");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO tasks (id, product_id, stage_id, round_id, agent_id, title, instruction, status, computer_provider, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?)`,
        params: [
          id,
          parsed.data.productId ?? null,
          parsed.data.stageId ?? null,
          parsed.data.roundId ?? null,
          parsed.data.agentId,
          parsed.data.title,
          parsed.data.instruction,
          parsed.data.computerProvider,
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId ?? null,
        stageId: parsed.data.stageId ?? null,
        agentId: parsed.data.agentId,
        eventType: "task.spawned",
        summary: `Spawned async task "${parsed.data.title}" for ${parsed.data.agentId}`,
        data: { taskId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, status: "queued", createdAt: now }, 201);
  });

  app.patch("/tasks/:id", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const existing = await db.first<Record<string, unknown>>("SELECT * FROM tasks WHERE id = ?", [id]);
    if (!existing) return c.json({ error: "NOT_FOUND" }, 404);
    const parsed = UpdateTaskSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid task update.", parsed.error.flatten());

    const now = nowIso();
    await db.run(
      `UPDATE tasks SET status = ?, progress_pct = ?, latest_milestone = ?, cost_inr = ?, harness_used = ?, version = version + 1, updated_at = ?
       WHERE id = ?`,
      [
        parsed.data.status ?? existing.status,
        parsed.data.progressPct ?? existing.progress_pct,
        parsed.data.latestMilestone ?? existing.latest_milestone,
        parsed.data.costInr ?? existing.cost_inr,
        parsed.data.harnessUsed !== undefined ? parsed.data.harnessUsed : existing.harness_used,
        now,
        id,
      ],
    );
    return c.json({ id, updatedAt: now });
  });

  app.get("/constraints", async (c) => {
    const { db } = c.get("runtime");
    const productId = c.req.query("productId");
    const rows = productId
      ? await db.all("SELECT * FROM founder_constraints WHERE product_id = ? AND deleted_at IS NULL ORDER BY created_at DESC", [productId])
      : await db.all("SELECT * FROM founder_constraints WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 100");
    return c.json({ constraints: rows });
  });

  app.post("/constraints", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateConstraintSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid Founder Constraint.", parsed.error.flatten());
    const id = newId("cst");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO founder_constraints (id, product_id, stage_id, artifact_id, scope, target_key, locked_value_json, note, locked, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        params: [
          id,
          parsed.data.productId,
          parsed.data.stageId ?? null,
          parsed.data.artifactId ?? null,
          parsed.data.scope,
          parsed.data.targetKey,
          JSON.stringify(parsed.data.lockedValue),
          parsed.data.note,
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId,
        stageId: parsed.data.stageId ?? null,
        eventType: "constraint.locked",
        summary: `Locked Founder Constraint ${parsed.data.scope}:${parsed.data.targetKey}`,
        data: { constraintId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, locked: true, createdAt: now }, 201);
  });

  app.post("/constraints/:id/toggle", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const row = await db.first<{ locked: number; product_id: string }>(
      "SELECT locked, product_id FROM founder_constraints WHERE id = ?",
      [id],
    );
    if (!row) return c.json({ error: "NOT_FOUND" }, 404);
    const nextLocked = row.locked ? 0 : 1;
    const now = nowIso();
    await db.batch([
      { sql: "UPDATE founder_constraints SET locked = ?, version = version + 1, updated_at = ? WHERE id = ?", params: [nextLocked, now, id] },
      activityStmt({
        id: newId("act"),
        productId: row.product_id,
        eventType: nextLocked ? "constraint.locked" : "constraint.unlocked",
        summary: `${nextLocked ? "Locked" : "Unlocked"} Founder Constraint ${id}`,
        createdAt: now,
      }),
    ]);
    return c.json({ id, locked: Boolean(nextLocked) });
  });

  app.get("/stalls", async (c) => {
    const { db } = c.get("runtime");
    const rows = await db.all(
      "SELECT * FROM stall_alerts WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 50",
    );
    return c.json({ stalls: rows });
  });

  app.post("/stalls", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateStallSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid stall alert.", parsed.error.flatten());
    const id = newId("stl");
    const now = nowIso();
    const stmts = [
      {
        sql: `INSERT INTO stall_alerts (id, product_id, stage_id, task_id, agent_id, reason, blocker_summary, attempted_fixes_json, proposed_options_json, jump_in_json, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
        params: [
          id,
          parsed.data.productId,
          parsed.data.stageId ?? null,
          parsed.data.taskId ?? null,
          parsed.data.agentId,
          parsed.data.reason,
          parsed.data.blockerSummary,
          JSON.stringify(parsed.data.attemptedFixes),
          JSON.stringify(parsed.data.proposedOptions),
          JSON.stringify(parsed.data.jumpIn),
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId,
        stageId: parsed.data.stageId ?? null,
        agentId: parsed.data.agentId,
        tier: "p0_urgent",
        eventType: "stall.detected",
        summary: `Stalled (${parsed.data.agentId}): ${parsed.data.blockerSummary}`,
        data: { stallId: id, jumpIn: parsed.data.jumpIn },
        createdAt: now,
      }),
    ];
    if (parsed.data.taskId) {
      stmts.push({
        sql: "UPDATE tasks SET status = 'stalled', updated_at = ? WHERE id = ?",
        params: [now, parsed.data.taskId],
      });
    }
    await db.batch(stmts);
    return c.json({ id, status: "open", createdAt: now }, 201);
  });

  app.post("/stalls/:id/hand-back", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const stall = await db.first<{ id: string; product_id: string; task_id: string | null; agent_id: string }>(
      "SELECT id, product_id, task_id, agent_id FROM stall_alerts WHERE id = ?",
      [id],
    );
    if (!stall) return c.json({ error: "NOT_FOUND" }, 404);
    const body = (await c.req.json().catch(() => ({}))) as { note?: string };
    const now = nowIso();
    const stmts = [
      {
        sql: "UPDATE stall_alerts SET status = 'resolved_handed_back', resolved_at = ?, updated_at = ? WHERE id = ?",
        params: [now, now, id],
      },
      activityStmt({
        id: newId("act"),
        productId: stall.product_id,
        agentId: stall.agent_id,
        tier: "p1_digest",
        eventType: "stall.handed_back",
        summary: `Founder handed back stalled task to ${stall.agent_id}${body.note ? `: ${body.note}` : ""}`,
        createdAt: now,
      }),
    ];
    if (stall.task_id) {
      stmts.push({
        sql: "UPDATE tasks SET status = 'running', latest_milestone = ?, updated_at = ? WHERE id = ?",
        params: [`Resumed after Founder Step-In${body.note ? `: ${body.note}` : ""}`, now, stall.task_id],
      });
    }
    await db.batch(stmts);
    return c.json({ id, status: "resolved_handed_back", resumedTaskId: stall.task_id });
  });

  app.post("/annotations", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateAnnotationSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid annotation.", parsed.error.flatten());
    const id = newId("ann");
    const now = nowIso();
    await db.run(
      `INSERT INTO annotations (id, product_id, artifact_id, target_type, anchor_json, comment, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, parsed.data.productId, parsed.data.artifactId, parsed.data.targetType, JSON.stringify(parsed.data.anchor), parsed.data.comment, now, now],
    );
    return c.json({ id, createdAt: now }, 201);
  });

  return app;
}
