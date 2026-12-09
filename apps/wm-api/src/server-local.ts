import { serve } from "@hono/node-server";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "./worker-entry.js";
import { createNodeSqliteClient } from "./db/client.js";
import { runMigrationsAndSeed } from "./db/migrate.js";

const dataDir = process.env.NIRMAAN_WM_DATA_DIR ?? path.join(os.homedir(), "Nirmaan", "wm-local");
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, "wm.sqlite");
const port = Number(process.env.PORT ?? 8787);

const db = await createNodeSqliteClient(dbPath);
await runMigrationsAndSeed(db);

const app = createApp({
  db,
  adminSecret: process.env.NIRMAAN_ADMIN_SECRET,
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
  telegramChatId: process.env.TELEGRAM_CHAT_ID,
});

serve({ fetch: app.fetch, port, hostname: "127.0.0.1" }, () => {
  console.log(`Nirmaan WM API listening on http://127.0.0.1:${port} (db: ${dbPath})`);
});
