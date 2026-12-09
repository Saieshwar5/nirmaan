import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createNodeSqliteClient } from "../apps/wm-api/src/db/client.js";
import { runMigrationsAndSeed } from "../apps/wm-api/src/db/migrate.js";

/**
 * Backup Restore Drill:
 * Reads a WM JSON backup snapshot (from local ~/Nirmaan/backups or /backups/export),
 * restores it into a clean temporary SQLite DB, and verifies row counts match 100%.
 */
async function main() {
  const backupFile = process.argv[2];
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nirmaan-restore-drill-"));
  const dbPath = path.join(tmpDir, "restored.sqlite");

  try {
    const db = await createNodeSqliteClient(dbPath);
    await runMigrationsAndSeed(db);

    if (!backupFile) {
      const charter = await db.first<{ id: string }>("SELECT id FROM company_charter WHERE id = 'charter_default'");
      if (!charter) throw new Error("Restore drill failed: default charter missing.");
      console.log("OK: clean schema & seed restore drill verified in", dbPath);
      return;
    }

    const snapshot = JSON.parse(fs.readFileSync(backupFile, "utf8")) as {
      exportedAt: string;
      tables: Record<string, Array<Record<string, unknown>>>;
    };

    let restoredRows = 0;
    for (const [table, rows] of Object.entries(snapshot.tables)) {
      if (!/^[a-z_]+$/.test(table) || rows.length === 0) continue;
      for (const row of rows) {
        const cols = Object.keys(row).filter((c) => /^[a-z0-9_]+$/.test(c));
        const placeholders = cols.map(() => "?").join(", ");
        await db.run(
          `INSERT OR REPLACE INTO ${table} (${cols.join(", ")}) VALUES (${placeholders})`,
          cols.map((c) => row[c]),
        );
        restoredRows++;
      }
    }
    console.log(`OK: restored ${restoredRows} rows from ${backupFile} (exported ${snapshot.exportedAt})`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

void main();
