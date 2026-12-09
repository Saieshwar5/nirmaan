import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  createAuthMiddleware,
  createIdempotencyMiddleware,
  type WmAppVariables,
  type WmRuntimeEnv,
} from "./auth/middleware.js";
import { createTelegramBotRoutes } from "./ceo-bot/telegram.js";
import { buildExecutiveDigest, runOrchestratorTick } from "./orchestrator/index.js";
import { createAuthRoutes } from "./routes/auth.js";
import { createCharterRoutes } from "./routes/charter.js";
import { createGovernanceRoutes } from "./routes/governance.js";
import { createLibraryAndOpsRoutes } from "./routes/library-ops.js";
import { createProductRoutes } from "./routes/products.js";
import { createRelayRoutes } from "./routes/relay.js";
import { createRoundRoutes } from "./routes/rounds.js";

export function createWmApp(getRuntime: () => WmRuntimeEnv): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.use("*", cors());
  app.use("*", async (c, next) => {
    c.set("runtime", getRuntime());
    await next();
  });

  app.get("/health", (c) => c.json({ ok: true, service: "nirmaan-wm-api", version: "0.1.0" }));

  app.use("*", createAuthMiddleware());
  app.use("*", createIdempotencyMiddleware());

  app.route("/auth", createAuthRoutes());
  app.route("/webhooks", createTelegramBotRoutes());
  app.route("/", createCharterRoutes());
  app.route("/", createProductRoutes());
  app.route("/", createRoundRoutes());
  app.route("/", createRelayRoutes());
  app.route("/", createGovernanceRoutes());
  app.route("/", createLibraryAndOpsRoutes());

  app.post("/orchestrator/tick", async (c) => {
    const report = await runOrchestratorTick(c.get("runtime"));
    return c.json({ report });
  });

  app.get("/digest", async (c) => {
    const digest = await buildExecutiveDigest(c.get("runtime"));
    return c.json({ digest });
  });

  return app;
}
