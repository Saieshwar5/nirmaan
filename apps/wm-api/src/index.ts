import { createApp } from "./worker-entry.js";
import { createD1Client } from "./db/client.js";
import { buildExecutiveDigest, runNightlyBackupToR2, runOrchestratorTick } from "./orchestrator/index.js";

export interface CloudflareEnv {
  DB: D1Database;
  ARTIFACTS_BUCKET: R2Bucket;
  BACKUP_BUCKET: R2Bucket;
  ADMIN_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

export default {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const app = createApp({
      db: createD1Client(env.DB),
      adminSecret: env.ADMIN_SECRET,
      telegramBotToken: env.TELEGRAM_BOT_TOKEN,
      telegramChatId: env.TELEGRAM_CHAT_ID,
      artifactsBucket: env.ARTIFACTS_BUCKET,
      backupBucket: env.BACKUP_BUCKET,
    });
    return app.fetch(request, env, ctx);
  },

  async scheduled(event: ScheduledEvent, env: CloudflareEnv): Promise<void> {
    const runtime = {
      db: createD1Client(env.DB),
      telegramBotToken: env.TELEGRAM_BOT_TOKEN,
      telegramChatId: env.TELEGRAM_CHAT_ID,
      artifactsBucket: env.ARTIFACTS_BUCKET,
      backupBucket: env.BACKUP_BUCKET,
    };
    if (event.cron === "0 21 * * *") {
      await runNightlyBackupToR2(runtime);
      return;
    }
    if (event.cron === "30 2,14 * * *") {
      await buildExecutiveDigest(runtime);
      return;
    }
    await runOrchestratorTick(runtime);
  },
};
