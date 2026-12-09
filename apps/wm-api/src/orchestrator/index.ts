import { activityStmt, type WmRuntimeEnv } from "../auth/middleware.js";
import { newId, nowIso } from "../db/client.js";
import { mapCharterRow } from "../routes/charter.js";

export interface OrchestratorTickReport {
  checkedAt: string;
  globalPaused: boolean;
  computeCapExceeded: boolean;
  dailySpendInr: number;
  stallsFlagged: number;
  schedulesTriggered: string[];
}

/**
 * 24/7 Cloud Orchestrator tick (runs on Cloudflare Cron every 15 minutes or on demand).
 * Plain deterministic code owns scheduling, compute-cap circuit breakers, and stall detection.
 */
export async function runOrchestratorTick(runtime: WmRuntimeEnv): Promise<OrchestratorTickReport> {
  const { db } = runtime;
  const now = nowIso();
  const charterRow = await db.first("SELECT * FROM company_charter WHERE id = 'charter_default'");
  const charter = charterRow ? mapCharterRow(charterRow) : null;

  if (!charter || charter.globalPaused) {
    return {
      checkedAt: now,
      globalPaused: true,
      computeCapExceeded: false,
      dailySpendInr: 0,
      stallsFlagged: 0,
      schedulesTriggered: [],
    };
  }

  // 1. Check daily compute cap breaker (E2B + API runs today).
  const dayStart = `${now.slice(0, 10)}T00:00:00.000Z`;
  const spendRow = await db.first<{ total: number | null }>(
    "SELECT SUM(cost_inr) AS total FROM tasks WHERE updated_at >= ? AND deleted_at IS NULL",
    [dayStart],
  );
  const dailySpendInr = Number(spendRow?.total ?? 0);
  const computeCapExceeded =
    charter.dailyComputeCapInr > 0 && dailySpendInr >= charter.dailyComputeCapInr;

  if (computeCapExceeded) {
    const existingCapAction = await db.first<{ id: string }>(
      "SELECT id FROM actions WHERE kind = 'compute_topup' AND status = 'pending' AND created_at >= ?",
      [dayStart],
    );
    if (!existingCapAction) {
      await db.batch([
        {
          sql: `INSERT INTO actions (id, agent_id, kind, title, rationale, impact_summary, payload_json, status, idempotency_key, expires_at, created_at, updated_at)
                VALUES (?, 'chief_of_staff', 'compute_topup', ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
          params: [
            newId("actn"),
            `Daily compute cap reached (₹${dailySpendInr.toFixed(0)} / ₹${charter.dailyComputeCapInr})`,
            "Autonomous background tasks paused to protect daily compute budget.",
            `Spend today: ₹${dailySpendInr.toFixed(2)}`,
            JSON.stringify({ dailySpendInr, capInr: charter.dailyComputeCapInr }),
            `compute_topup_${now.slice(0, 10)}`,
            new Date(Date.now() + 86_400_000).toISOString(),
            now,
            now,
          ],
        },
        activityStmt({
          id: newId("act"),
          agentId: "chief_of_staff",
          tier: "p0_urgent",
          eventType: "compute_cap.reached",
          summary: `Paused background dispatch: daily compute cap ₹${charter.dailyComputeCapInr} reached`,
          createdAt: now,
        }),
      ]);
    }
  }

  // 2. Deterministic Stall / No-Progress Watchdog on running tasks.
  const cutoffIso = new Date(Date.now() - charter.stallTimeoutMinutes * 60_000).toISOString();
  const staleTasks = await db.all<{ id: string; product_id: string | null; stage_id: string | null; agent_id: string; title: string }>(
    `SELECT id, product_id, stage_id, agent_id, title FROM tasks
     WHERE status = 'running' AND updated_at < ? AND deleted_at IS NULL`,
    [cutoffIso],
  );

  let stallsFlagged = 0;
  for (const t of staleTasks) {
    const openStall = await db.first<{ id: string }>(
      "SELECT id FROM stall_alerts WHERE task_id = ? AND status = 'open'",
      [t.id],
    );
    if (openStall) continue;
    const stallId = newId("stl");
    await db.batch([
      { sql: "UPDATE tasks SET status = 'stalled', updated_at = ? WHERE id = ?", params: [now, t.id] },
      {
        sql: `INSERT INTO stall_alerts (id, product_id, stage_id, task_id, agent_id, reason, blocker_summary, attempted_fixes_json, proposed_options_json, jump_in_json, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, 'no_milestone_timeout', ?, '["Waited past charter stall timeout"]', '["Step In & Hand Back", "Give 1-line hint", "Switch harness / Redirect"]', ?, 'open', ?, ?)`,
        params: [
          stallId,
          t.product_id ?? "studio",
          t.stage_id,
          t.id,
          t.agent_id,
          `No progress on "${t.title}" for > ${charter.stallTimeoutMinutes} min`,
          JSON.stringify({ route: "agents", agentId: t.agent_id, taskId: t.id, productId: t.product_id ?? undefined }),
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: t.product_id,
        stageId: t.stage_id,
        agentId: t.agent_id,
        tier: "p0_urgent",
        eventType: "stall.watchdog_triggered",
        summary: `Watchdog flagged stalled task "${t.title}" (${t.agent_id})`,
        data: { stallId, taskId: t.id },
        createdAt: now,
      }),
    ]);
    stallsFlagged++;
  }

  // 3. Enabled schedules audit (actual cron firing skips when compute cap exceeded).
  const schedulesTriggered: string[] = [];
  if (!computeCapExceeded) {
    const enabledSchedules = await db.all<{ id: string; key: string }>(
      "SELECT id, key FROM triggers_schedules WHERE enabled = 1 AND deleted_at IS NULL",
    );
    for (const s of enabledSchedules) {
      schedulesTriggered.push(s.key);
    }
  }

  return {
    checkedAt: now,
    globalPaused: false,
    computeCapExceeded,
    dailySpendInr,
    stallsFlagged,
    schedulesTriggered,
  };
}

export async function buildExecutiveDigest(runtime: WmRuntimeEnv): Promise<string> {
  const { db } = runtime;
  const since = new Date(Date.now() - 12 * 3_600_000).toISOString();
  const [stalls, pendingActions, recentP1] = await Promise.all([
    db.all<{ agent_id: string; blocker_summary: string }>(
      "SELECT agent_id, blocker_summary FROM stall_alerts WHERE status = 'open' AND deleted_at IS NULL",
    ),
    db.all<{ title: string; kind: string }>(
      "SELECT title, kind FROM actions WHERE status = 'pending' AND deleted_at IS NULL",
    ),
    db.all<{ summary: string }>(
      "SELECT summary FROM activity WHERE created_at >= ? AND tier IN ('p0_urgent', 'p1_digest') ORDER BY created_at DESC LIMIT 12",
      [since],
    ),
  ]);

  const lines = [
    "Nirmaan Executive Digest",
    `Stalled tasks needing Jump-In: ${stalls.length}`,
    `Pending 10% approvals: ${pendingActions.length}`,
    "",
    "Recent highlights:",
    ...(recentP1.length ? recentP1.map((r) => `• ${r.summary}`) : ["• Quiet period — no escalations."]),
  ];
  return lines.join("\n");
}

export async function runNightlyBackupToR2(runtime: WmRuntimeEnv): Promise<{ key: string; bytes: number }> {
  const { db, backupBucket } = runtime;
  const now = nowIso();
  const tables = ["company_charter", "products", "stages", "rounds", "artifacts", "dossiers", "handoffs", "decisions", "founder_constraints", "studio_vendors", "studio_materials", "ledger_entries"];
  const dump: Record<string, unknown[]> = {};
  for (const t of tables) {
    dump[t] = await db.all(`SELECT * FROM ${t}`);
  }
  const payload = JSON.stringify({ exportedAt: now, schemaVersion: 1, tables: dump });
  const key = `nightly/nirmaan-${now.slice(0, 10)}.json`;
  if (backupBucket) {
    await backupBucket.put(key, payload, { httpMetadata: { contentType: "application/json" } });
  }
  return { key, bytes: payload.length };
}
