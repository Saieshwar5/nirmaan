import {
  DecisionKindSchema,
  RoundBriefSchema,
  TransitionError,
  assertValidRoundTransition,
  computeDownstreamStaleStages,
  evaluateGateDecision,
  resolveCheckpointPolicy,
  type StageKey,
  type StageStatus,
} from "@nirmaan/shared";
import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso, type SqlStatement } from "../db/client.js";
import { mapCharterRow } from "./charter.js";

const SubmitRoundSchema = z.object({
  summary: z.string().min(1),
  costInr: z.number().min(0).default(0),
  durationSec: z.number().int().min(0).default(0),
});

const DecisionInputSchema = z.object({
  kind: DecisionKindSchema,
  note: z.string().default(""),
  targetStageId: z.string().nullable().optional(),
  handoffContent: z.string().optional(),
});

const GuidanceInputSchema = z.object({
  text: z.string().min(1).max(4000),
  createdFrom: z.enum(["agent_page", "stage_page", "ceo_bot"]).default("agent_page"),
});

export function createRoundRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.post("/stages/:id/rounds", async (c) => {
    const { db } = c.get("runtime");
    const stageId = c.req.param("id");
    const stage = await db.first<{ id: string; product_id: string }>(
      "SELECT id, product_id FROM stages WHERE id = ? AND deleted_at IS NULL",
      [stageId],
    );
    if (!stage) return c.json({ error: "NOT_FOUND" }, 404);
    const parsed = RoundBriefSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid round brief.", parsed.error.flatten());

    const last = await db.first<{ max_num: number | null }>(
      "SELECT MAX(round_number) AS max_num FROM rounds WHERE stage_id = ?",
      [stageId],
    );
    const nextNumber = (last?.max_num ?? 0) + 1;
    const roundId = newId("rnd");
    const now = nowIso();

    await db.batch([
      {
        sql: `INSERT INTO rounds (id, stage_id, round_number, status, brief_json, created_at, updated_at)
              VALUES (?, ?, ?, 'draft_brief', ?, ?, ?)`,
        params: [roundId, stageId, nextNumber, JSON.stringify(parsed.data), now, now],
      },
      activityStmt({
        id: newId("act"),
        productId: stage.product_id,
        stageId,
        roundId,
        eventType: "round.created",
        summary: `Drafted Round ${nextNumber} brief`,
        createdAt: now,
      }),
    ]);
    return c.json({ id: roundId, stageId, number: nextNumber, status: "draft_brief" }, 201);
  });

  app.post("/rounds/:id/confirm", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const round = await db.first<{ id: string; stage_id: string; status: string }>(
      "SELECT id, stage_id, status FROM rounds WHERE id = ? AND deleted_at IS NULL",
      [id],
    );
    if (!round) return c.json({ error: "NOT_FOUND" }, 404);
    try {
      assertValidRoundTransition(round.status as never, "confirmed");
    } catch (e) {
      if (e instanceof TransitionError) return c.json({ error: e.code, message: e.message }, 409);
      throw e;
    }
    const now = nowIso();
    await db.batch([
      { sql: "UPDATE rounds SET status = 'running', version = version + 1, updated_at = ? WHERE id = ?", params: [now, id] },
      { sql: "UPDATE stages SET status = 'working', version = version + 1, updated_at = ? WHERE id = ?", params: [now, round.stage_id] },
      activityStmt({
        id: newId("act"),
        stageId: round.stage_id,
        roundId: id,
        eventType: "round.confirmed",
        summary: `Confirmed brief and started round ${id}`,
        createdAt: now,
      }),
    ]);
    return c.json({ id, status: "running" });
  });

  app.post("/rounds/:id/submit", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const round = await db.first<{ id: string; stage_id: string; status: string }>(
      "SELECT id, stage_id, status FROM rounds WHERE id = ? AND deleted_at IS NULL",
      [id],
    );
    if (!round) return c.json({ error: "NOT_FOUND" }, 404);
    const parsed = SubmitRoundSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid submit payload.", parsed.error.flatten());
    try {
      assertValidRoundTransition(round.status as never, "submitted");
    } catch (e) {
      if (e instanceof TransitionError) return c.json({ error: e.code, message: e.message }, 409);
      throw e;
    }

    const stage = await db.first<{ product_id: string; key: string }>(
      "SELECT product_id, key FROM stages WHERE id = ?",
      [round.stage_id],
    );
    const now = nowIso();
    await db.batch([
      {
        sql: `UPDATE rounds SET status = 'submitted', summary = ?, cost_inr = ?, duration_s = ?, version = version + 1, updated_at = ? WHERE id = ?`,
        params: [parsed.data.summary, parsed.data.costInr, parsed.data.durationSec, now, id],
      },
      { sql: "UPDATE stages SET status = 'in_review', version = version + 1, updated_at = ? WHERE id = ?", params: [now, round.stage_id] },
      activityStmt({
        id: newId("act"),
        productId: stage?.product_id ?? null,
        stageId: round.stage_id,
        roundId: id,
        tier: "p1_digest",
        eventType: "round.submitted",
        summary: `Submitted ${stage?.key ?? "stage"} round for review`,
        createdAt: now,
      }),
    ]);
    return c.json({ id, status: "submitted" });
  });

  app.post("/rounds/:id/decision", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const round = await db.first<{ id: string; stage_id: string; round_number: number; status: string; brief_json: string }>(
      "SELECT id, stage_id, round_number, status, brief_json FROM rounds WHERE id = ? AND deleted_at IS NULL",
      [id],
    );
    if (!round) return c.json({ error: "NOT_FOUND" }, 404);
    const parsed = DecisionInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid decision payload.", parsed.error.flatten());

    let outcome;
    try {
      outcome = evaluateGateDecision(round.status as never, parsed.data.kind, parsed.data.targetStageId);
    } catch (e) {
      if (e instanceof TransitionError) return c.json({ error: e.code, message: e.message }, 409);
      throw e;
    }

    const stage = await db.first<{ id: string; product_id: string; key: string; stage_order: number }>(
      "SELECT id, product_id, key, stage_order FROM stages WHERE id = ?",
      [round.stage_id],
    );
    if (!stage) return c.json({ error: "STAGE_NOT_FOUND" }, 404);

    const allStages = await db.all<{ id: string; stage_order: number; status: StageStatus }>(
      "SELECT id, stage_order, status FROM stages WHERE product_id = ? AND deleted_at IS NULL ORDER BY stage_order ASC",
      [stage.product_id],
    );
    const charterRow = await db.first("SELECT * FROM company_charter WHERE id = 'charter_default'");
    const charter = charterRow ? mapCharterRow(charterRow) : null;
    const now = nowIso();
    const decisionId = newId("dec");

    const stmts: SqlStatement[] = [
      {
        sql: `INSERT INTO decisions (id, round_id, kind, note, target_stage_id, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        params: [decisionId, id, parsed.data.kind, parsed.data.note, parsed.data.targetStageId ?? null, now, now],
      },
      {
        sql: "UPDATE rounds SET status = ?, version = version + 1, updated_at = ? WHERE id = ?",
        params: [outcome.nextRoundStatus, now, id],
      },
      {
        sql: "UPDATE stages SET status = ?, version = version + 1, updated_at = ? WHERE id = ?",
        params: [outcome.nextStageStatus, now, stage.id],
      },
    ];

    let nextStageId: string | null = null;
    let nextRoundId: string | null = null;
    let staleStageIds: string[] = [];

    if (outcome.advanceNextStage) {
      const nextStage = allStages.find((s) => s.stage_order > stage.stage_order && s.status !== "skipped");
      if (nextStage) {
        nextStageId = nextStage.id;
        const autoStart =
          charter &&
          resolveCheckpointPolicy(charter as never, "round_brief_after_handoff", {
            stageKey: stage.key as StageKey,
          }).policy === "auto_within_charter";
        stmts.push({
          sql: `INSERT INTO handoffs (id, product_id, from_stage_id, to_stage_id, content, approved_at, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          params: [
            newId("hnd"),
            stage.product_id,
            stage.id,
            nextStage.id,
            parsed.data.handoffContent ?? `Approved handoff from ${stage.key}. ${parsed.data.note}`.trim(),
            now,
            now,
            now,
          ],
        });
        stmts.push({
          sql: "UPDATE stages SET status = ?, version = version + 1, updated_at = ? WHERE id = ?",
          params: [autoStart ? "working" : "briefing", now, nextStage.id],
        });
        stmts.push({
          sql: "UPDATE products SET current_stage_id = ?, version = version + 1, updated_at = ? WHERE id = ?",
          params: [nextStage.id, now, stage.product_id],
        });
        if (autoStart) {
          nextRoundId = newId("rnd");
          stmts.push({
            sql: `INSERT INTO rounds (id, stage_id, round_number, status, brief_json, created_at, updated_at)
                  VALUES (?, ?, 1, 'running', ?, ?, ?)`,
            params: [
              nextRoundId,
              nextStage.id,
              JSON.stringify({
                goal: `Auto-started from approved ${stage.key} handoff`,
                scope: parsed.data.handoffContent ?? parsed.data.note,
                sources: [],
                acceptanceCriteria: [],
                budgetMinutes: 45,
                budgetInr: 250,
              }),
              now,
              now,
            ],
          });
        }
      }
    }

    if (outcome.createNextRound) {
      nextRoundId = newId("rnd");
      stmts.push({
        sql: `INSERT INTO rounds (id, stage_id, round_number, status, brief_json, created_at, updated_at)
              VALUES (?, ?, ?, 'running', ?, ?, ?)`,
        params: [nextRoundId, stage.id, round.round_number + 1, round.brief_json, now, now],
      });
    }

    if (outcome.reopenTargetStage && parsed.data.targetStageId) {
      const targetId = parsed.data.targetStageId;
      staleStageIds = computeDownstreamStaleStages(
        allStages.map((s) => ({ id: s.id, order: s.stage_order, status: s.status })),
        targetId,
      );
      stmts.push({
        sql: "UPDATE stages SET status = 'reopened', version = version + 1, updated_at = ? WHERE id = ?",
        params: [now, targetId],
      });
      for (const sid of staleStageIds) {
        stmts.push({
          sql: "UPDATE stages SET status = 'stale', stale_reason = ?, version = version + 1, updated_at = ? WHERE id = ?",
          params: [`Upstream stage reopened: ${parsed.data.note || "change requested"}`, now, sid],
        });
      }
    }

    stmts.push(
      activityStmt({
        id: newId("act"),
        productId: stage.product_id,
        stageId: stage.id,
        roundId: id,
        tier: "p1_digest",
        eventType: `decision.${parsed.data.kind}`,
        summary: `Founder decided '${parsed.data.kind}' on ${stage.key} round ${round.round_number}`,
        data: { decisionId, nextStageId, nextRoundId, staleStageIds },
        createdAt: now,
      }),
    );

    await db.batch(stmts);
    return c.json({ decisionId, outcome, nextStageId, nextRoundId, staleStageIds });
  });

  app.post("/rounds/:id/guidance", async (c) => {
    const { db } = c.get("runtime");
    const roundId = c.req.param("id");
    const parsed = GuidanceInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid guidance.", parsed.error.flatten());
    const id = newId("gdn");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO guidance (id, round_id, text, created_from, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
        params: [id, roundId, parsed.data.text, parsed.data.createdFrom, now, now],
      },
      activityStmt({
        id: newId("act"),
        roundId,
        eventType: "guidance.added",
        summary: `Guidance added: "${parsed.data.text.slice(0, 100)}"`,
        createdAt: now,
      }),
    ]);
    return c.json({ id, roundId, text: parsed.data.text }, 201);
  });

  return app;
}
