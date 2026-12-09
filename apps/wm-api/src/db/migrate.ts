import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nowIso, type DbClient } from "./client.js";

const DEFAULT_STAGES = [
  { key: "research", label: "Research", order: 1, ownerAgentId: "research" },
  { key: "design", label: "Design & Dev", order: 2, ownerAgentId: "design" },
  { key: "procurement", label: "Procurement", order: 3, ownerAgentId: "procurement" },
  { key: "finance", label: "Finance", order: 4, ownerAgentId: "finance" },
  { key: "marketing", label: "Marketing & Sales", order: 5, ownerAgentId: "marketing" },
  { key: "launch", label: "Launch & Feedback", order: 6, ownerAgentId: "launch_support" },
] as const;

const DEFAULT_SCHEDULES = [
  { id: "sch_trend_scout", key: "trend_scout", label: "Daily Market & Trend Scout", agentId: "research", cronExpr: "0 4 * * *", enabled: 1 },
  { id: "sch_competitor_watch", key: "competitor_watch", label: "Competitor Price & Stock Watch", agentId: "research", cronExpr: "0 */6 * * *", enabled: 1 },
  { id: "sch_stall_watchdog", key: "stall_watchdog", label: "Stall & Progress Velocity Watchdog", agentId: "chief_of_staff", cronExpr: "*/15 * * * *", enabled: 1 },
  { id: "sch_reorder_check", key: "reorder_check", label: "SKU Stock Velocity & Reorder Check", agentId: "logistics", cronExpr: "0 5 * * *", enabled: 1 },
  { id: "sch_exec_digest", key: "exec_digest", label: "Morning & Evening Executive Digest", agentId: "chief_of_staff", cronExpr: "30 2,14 * * *", enabled: 1 },
] as const;

export function loadInitialMigrationSql(): string {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const sqlPath = path.resolve(dir, "../../migrations/0001_initial.sql");
  return fs.readFileSync(sqlPath, "utf8");
}

export async function runMigrationsAndSeed(db: DbClient, sql?: string): Promise<void> {
  const migration = sql ?? loadInitialMigrationSql();
  await db.execRaw(migration);

  const now = nowIso();
  const charter = await db.first<{ id: string }>("SELECT id FROM company_charter WHERE id = 'charter_default'");
  if (!charter) {
    await db.run(
      `INSERT INTO company_charter (id, autonomy_preset, created_at, updated_at)
       VALUES ('charter_default', 'balanced_90', ?, ?)`,
      [now, now],
    );
  }

  const tpl = await db.first<{ id: string }>("SELECT id FROM stage_templates WHERE id = 'tpl_default'");
  if (!tpl) {
    await db.run(
      `INSERT INTO stage_templates (id, name, stages_json, created_at, updated_at)
       VALUES ('tpl_default', 'Standard Physical Product Pipeline', ?, ?, ?)`,
      [JSON.stringify(DEFAULT_STAGES), now, now],
    );
  }

  for (const s of DEFAULT_SCHEDULES) {
    const existing = await db.first<{ id: string }>("SELECT id FROM triggers_schedules WHERE id = ?", [s.id]);
    if (!existing) {
      await db.run(
        `INSERT INTO triggers_schedules (id, key, label, agent_id, cron_expr, enabled, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.key, s.label, s.agentId, s.cronExpr, s.enabled, now, now],
      );
    }
  }
}

export { DEFAULT_STAGES };
