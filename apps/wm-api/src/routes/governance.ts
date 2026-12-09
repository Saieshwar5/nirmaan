import { ActionKindSchema, AgentIdSchema, computeDownstreamStaleStages, type StageStatus } from "@nirmaan/shared";
import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso, type SqlStatement } from "../db/client.js";

const CreateActionSchema = z.object({
  productId: z.string().nullable().optional(),
  stageId: z.string().nullable().optional(),
  agentId: AgentIdSchema,
  kind: ActionKindSchema,
  title: z.string().min(1).max(200),
  rationale: z.string().default(""),
  impactSummary: z.string().default(""),
  payload: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().min(4),
  ttlDays: z.number().int().min(1).max(30).default(7),
});

const ActionDecisionSchema = z.object({
  decision: z.enum(["approve", "edit_and_approve", "reject"]),
  editedPayload: z.record(z.string(), z.unknown()).optional(),
  note: z.string().default(""),
});

const CreateChangeRequestSchema = z.object({
  productId: z.string().min(1),
  fromStageId: z.string().min(1),
  toStageId: z.string().min(1),
  fromAgentId: AgentIdSchema,
  toAgentId: AgentIdSchema,
  reason: z.string().min(3),
  impactSummary: z.string().default(""),
});

const CreateConsultSchema = z.object({
  productId: z.string().min(1),
  fromStageId: z.string().min(1),
  toStageId: z.string().min(1),
  fromAgentId: AgentIdSchema,
  toAgentId: AgentIdSchema,
  question: z.string().min(3),
});

export function createGovernanceRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.post("/actions", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateActionSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid action payload.", parsed.error.flatten());
    const id = newId("actn");
    const now = nowIso();
    const expiresAt = new Date(Date.now() + parsed.data.ttlDays * 86_400_000).toISOString();

    await db.batch([
      {
        sql: `INSERT INTO actions (id, product_id, stage_id, agent_id, kind, title, rationale, impact_summary, payload_json, status, idempotency_key, expires_at, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
        params: [
          id,
          parsed.data.productId ?? null,
          parsed.data.stageId ?? null,
          parsed.data.agentId,
          parsed.data.kind,
          parsed.data.title,
          parsed.data.rationale,
          parsed.data.impactSummary,
          JSON.stringify(parsed.data.payload),
          parsed.data.idempotencyKey,
          expiresAt,
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId ?? null,
        stageId: parsed.data.stageId ?? null,
        agentId: parsed.data.agentId,
        tier: "p0_urgent",
        eventType: "action.proposed",
        summary: `Needs approval (${parsed.data.kind}): ${parsed.data.title}`,
        data: { actionId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, status: "pending", expiresAt }, 201);
  });

  app.post("/actions/:id/decision", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const action = await db.first<{ id: string; status: string; payload_json: string; product_id: string | null; title: string; expires_at: string }>(
      "SELECT id, status, payload_json, product_id, title, expires_at FROM actions WHERE id = ?",
      [id],
    );
    if (!action) return c.json({ error: "NOT_FOUND" }, 404);
    if (action.status !== "pending") {
      return c.json({ error: "ALREADY_DECIDED", message: `Action is already '${action.status}'.` }, 409);
    }
    if (new Date(action.expires_at).getTime() < Date.now()) {
      await db.run("UPDATE actions SET status = 'expired', updated_at = ? WHERE id = ?", [nowIso(), id]);
      return c.json({ error: "ACTION_EXPIRED", message: "Action expired; agent must re-propose." }, 409);
    }

    const parsed = ActionDecisionSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid action decision.", parsed.error.flatten());

    const now = nowIso();
    const nextStatus =
      parsed.data.decision === "reject"
        ? "rejected"
        : parsed.data.decision === "edit_and_approve"
          ? "edited"
          : "approved";
    const finalPayload =
      parsed.data.decision === "edit_and_approve" && parsed.data.editedPayload
        ? JSON.stringify(parsed.data.editedPayload)
        : action.payload_json;

    await db.batch([
      {
        sql: "UPDATE actions SET status = ?, payload_json = ?, decided_at = ?, version = version + 1, updated_at = ? WHERE id = ?",
        params: [nextStatus, finalPayload, now, now, id],
      },
      activityStmt({
        id: newId("act"),
        productId: action.product_id,
        tier: "p1_digest",
        eventType: `action.${nextStatus}`,
        summary: `Founder ${nextStatus} action "${action.title}"`,
        data: { actionId: id, note: parsed.data.note },
        createdAt: now,
      }),
    ]);

    return c.json({ id, status: nextStatus, payload: JSON.parse(finalPayload), decidedAt: now });
  });

  // Cross-department Change Requests (1-tap founder approval required!)
  app.post("/change-requests", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateChangeRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid change request.", parsed.error.flatten());
    const id = newId("cr");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO change_requests (id, product_id, from_stage_id, to_stage_id, from_agent_id, to_agent_id, reason, impact_summary, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'proposed', ?, ?)`,
        params: [
          id,
          parsed.data.productId,
          parsed.data.fromStageId,
          parsed.data.toStageId,
          parsed.data.fromAgentId,
          parsed.data.toAgentId,
          parsed.data.reason,
          parsed.data.impactSummary,
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId,
        agentId: parsed.data.fromAgentId,
        tier: "p0_urgent",
        eventType: "change_request.proposed",
        summary: `Inter-agent approval needed: ${parsed.data.fromAgentId} -> ${parsed.data.toAgentId}: ${parsed.data.reason}`,
        data: { changeRequestId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, status: "proposed" }, 201);
  });

  app.post("/change-requests/:id/decision", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const cr = await db.first<{ id: string; product_id: string; to_stage_id: string; to_agent_id: string; reason: string; status: string }>(
      "SELECT id, product_id, to_stage_id, to_agent_id, reason, status FROM change_requests WHERE id = ?",
      [id],
    );
    if (!cr) return c.json({ error: "NOT_FOUND" }, 404);
    if (cr.status !== "proposed") return c.json({ error: "ALREADY_DECIDED" }, 409);

    const body = (await c.req.json().catch(() => ({}))) as { accept?: boolean };
    const accepted = Boolean(body.accept);
    const now = nowIso();
    const stmts: SqlStatement[] = [
      {
        sql: "UPDATE change_requests SET status = ?, decided_at = ?, version = version + 1, updated_at = ? WHERE id = ?",
        params: [accepted ? "accepted" : "declined", now, now, id],
      },
    ];

    let staleStageIds: string[] = [];
    if (accepted) {
      const stages = await db.all<{ id: string; stage_order: number; status: StageStatus }>(
        "SELECT id, stage_order, status FROM stages WHERE product_id = ? AND deleted_at IS NULL",
        [cr.product_id],
      );
      staleStageIds = computeDownstreamStaleStages(
        stages.map((s) => ({ id: s.id, order: s.stage_order, status: s.status })),
        cr.to_stage_id,
      );
      stmts.push({
        sql: "UPDATE stages SET status = 'reopened', version = version + 1, updated_at = ? WHERE id = ?",
        params: [now, cr.to_stage_id],
      });
      for (const sid of staleStageIds) {
        stmts.push({
          sql: "UPDATE stages SET status = 'stale', stale_reason = ?, version = version + 1, updated_at = ? WHERE id = ?",
          params: [`Upstream reopened by CR: ${cr.reason}`, now, sid],
        });
      }
      stmts.push({
        sql: `INSERT INTO tasks (id, product_id, stage_id, agent_id, title, instruction, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?)`,
        params: [newId("tsk"), cr.product_id, cr.to_stage_id, cr.to_agent_id, `Approved CR: ${cr.reason.slice(0, 80)}`, cr.reason, now, now],
      });
    }

    stmts.push(
      activityStmt({
        id: newId("act"),
        productId: cr.product_id,
        stageId: cr.to_stage_id,
        tier: "p1_digest",
        eventType: accepted ? "change_request.accepted" : "change_request.declined",
        summary: `Founder ${accepted ? "approved" : "declined"} CR to ${cr.to_agent_id}`,
        data: { changeRequestId: id, staleStageIds },
        createdAt: now,
      }),
    );

    await db.batch(stmts);
    return c.json({ id, status: accepted ? "accepted" : "declined", staleStageIds });
  });

  // Cross-department Consults (1-tap founder approval before Agent B answers!)
  app.post("/consults", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateConsultSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid consult payload.", parsed.error.flatten());
    const id = newId("cns");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO consults (id, product_id, from_stage_id, to_stage_id, from_agent_id, to_agent_id, question, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, 'proposed', ?, ?)`,
        params: [
          id,
          parsed.data.productId,
          parsed.data.fromStageId,
          parsed.data.toStageId,
          parsed.data.fromAgentId,
          parsed.data.toAgentId,
          parsed.data.question,
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId,
        agentId: parsed.data.fromAgentId,
        tier: "p0_urgent",
        eventType: "consult.proposed",
        summary: `Inter-agent consult approval needed: ${parsed.data.fromAgentId} asks ${parsed.data.toAgentId}`,
        data: { consultId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, status: "proposed" }, 201);
  });

  app.post("/consults/:id/approve", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const cns = await db.first<{ id: string; product_id: string; to_stage_id: string; to_agent_id: string; question: string; status: string }>(
      "SELECT id, product_id, to_stage_id, to_agent_id, question, status FROM consults WHERE id = ?",
      [id],
    );
    if (!cns) return c.json({ error: "NOT_FOUND" }, 404);
    const body = (await c.req.json().catch(() => ({}))) as { approve?: boolean };
    const approved = body.approve !== false;
    const now = nowIso();
    const stmts: SqlStatement[] = [
      {
        sql: "UPDATE consults SET status = ?, decided_at = ?, updated_at = ? WHERE id = ?",
        params: [approved ? "approved" : "declined", now, now, id],
      },
    ];
    if (approved) {
      stmts.push({
        sql: `INSERT INTO tasks (id, product_id, stage_id, agent_id, title, instruction, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?)`,
        params: [newId("tsk"), cns.product_id, cns.to_stage_id, cns.to_agent_id, `Consult: ${cns.question.slice(0, 80)}`, cns.question, now, now],
      });
    }
    await db.batch(stmts);
    return c.json({ id, status: approved ? "approved" : "declined" });
  });

  app.get("/needs-me", async (c) => {
    const { db } = c.get("runtime");
    const [stalls, pitches, reviewRounds, actions, changeRequests, consults] = await Promise.all([
      db.all("SELECT * FROM stall_alerts WHERE status = 'open' AND deleted_at IS NULL ORDER BY created_at DESC"),
      db.all("SELECT * FROM products WHERE status = 'pitch' AND deleted_at IS NULL ORDER BY created_at DESC"),
      db.all(
        `SELECT r.*, s.key AS stage_key, s.label AS stage_label, p.id AS product_id, p.name AS product_name
         FROM rounds r JOIN stages s ON r.stage_id = s.id JOIN products p ON s.product_id = p.id
         WHERE r.status = 'submitted' AND r.deleted_at IS NULL ORDER BY r.updated_at DESC`,
      ),
      db.all("SELECT * FROM actions WHERE status = 'pending' AND deleted_at IS NULL ORDER BY created_at DESC"),
      db.all("SELECT * FROM change_requests WHERE status = 'proposed' AND deleted_at IS NULL ORDER BY created_at DESC"),
      db.all("SELECT * FROM consults WHERE status = 'proposed' AND deleted_at IS NULL ORDER BY created_at DESC"),
    ]);

    const physicalTasks = actions.filter((a) => a.kind === "physical_task");
    const standardActions = actions.filter((a) => a.kind !== "physical_task");
    const totalCount =
      stalls.length + pitches.length + reviewRounds.length + actions.length + changeRequests.length + consults.length;

    return c.json({
      totalCount,
      stalled: stalls,
      greenlights: pitches,
      stageGates: reviewRounds,
      interAgent: { changeRequests, consults },
      actions: standardActions,
      yourHandsPhysical: physicalTasks,
    });
  });

  return app;
}
