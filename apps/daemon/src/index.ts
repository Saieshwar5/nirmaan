import { serve } from "@hono/node-server";
import { DEFAULT_AGENTS, type AgentId } from "@nirmaan/shared";
import { Hono } from "hono";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BrowserWallLockManager } from "./browser/wall-lock.js";
import { createE2BProvider } from "./computers/e2b.js";
import { ComputerProviderRegistry } from "./computers/interface.js";
import { createLocalLaptopProvider } from "./computers/local.js";
import { createDefaultHarnessAdapters, detectInstalledHarnesses } from "./harnesses/adapters.js";
import { HumanLikeAsyncEngine } from "./scheduler/async-engine.js";
import { LocalDaemonDb } from "./storage/local-db.js";
import { OutboxSyncManager } from "./sync/outbox.js";
import { inspectHeadlessToolchain } from "./toolchain/manager.js";
import { WifiPhotoUploadServer } from "./wifi-upload/server.js";

export function startNirmaanDaemon(opts?: { dataDir?: string; port?: number }) {
  const dataDir = opts?.dataDir ?? path.join(os.homedir(), "Nirmaan", "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const bootToken = crypto.randomBytes(24).toString("base64url");
  const localDb = new LocalDaemonDb(path.join(dataDir, "nirmaan.sqlite"));
  const wallLock = new BrowserWallLockManager();
  const outbox = new OutboxSyncManager({
    db: localDb,
    wmBaseUrl: process.env.NIRMAAN_WM_URL ?? "",
    deviceToken: process.env.NIRMAAN_DEVICE_TOKEN ?? "",
  });

  const secrets = new Map<string, string>();
  const getSecret = (k: string) => secrets.get(k) ?? process.env[k];

  const adapters = createDefaultHarnessAdapters(() => getSecret("OPENROUTER_API_KEY") ?? getSecret("FIREWORKS_API_KEY"));
  const computers = new ComputerProviderRegistry();
  computers.register(createLocalLaptopProvider());
  computers.register(createE2BProvider(() => getSecret("E2B_API_KEY")));

  const engine = new HumanLikeAsyncEngine(localDb, adapters);
  const wifiUploader = new WifiPhotoUploadServer();

  const app = new Hono();

  // Strict 127.0.0.1 boot-token auth on all daemon RPC endpoints.
  app.use("*", async (c, next) => {
    if (c.req.path === "/health") {
      await next();
      return;
    }
    if (c.req.header("x-nirmaan-daemon-token") !== bootToken) {
      return c.json({ error: "UNAUTHORIZED" }, 401);
    }
    await next();
  });

  app.get("/health", (c) =>
    c.json({
      ok: true,
      pid: process.pid,
      pendingOutbox: localDb.countPendingOutbox(),
      online: outbox.isOnline(),
    }),
  );

  app.get("/status", async (c) => {
    const [harnesses, computerStatuses, toolchain] = await Promise.all([
      detectInstalledHarnesses(() => getSecret("OPENROUTER_API_KEY") ?? getSecret("FIREWORKS_API_KEY")),
      computers.listStatuses(),
      inspectHeadlessToolchain(),
    ]);
    return c.json({
      pid: process.pid,
      online: outbox.isOnline(),
      pendingOutbox: localDb.countPendingOutbox(),
      activeTasks: engine.listTasks(),
      harnesses,
      computers: computerStatuses,
      toolchain,
    });
  });

  app.post("/tasks/spawn", async (c) => {
    const body = (await c.req.json()) as {
      agentId: AgentId;
      productId?: string | null;
      title: string;
      instruction: string;
    };
    const agent = DEFAULT_AGENTS.find((a) => a.id === body.agentId);
    if (!agent) return c.json({ error: "UNKNOWN_AGENT" }, 404);

    const workDir = path.join(os.homedir(), "Nirmaan", "products", body.productId ?? "studio", agent.id);
    fs.mkdirSync(workDir, { recursive: true });
    const task = engine.spawnBackgroundTask({
      agent,
      productId: body.productId ?? null,
      title: body.title,
      instruction: body.instruction,
      workDir,
      mcpConfigPath: path.join(workDir, "mcp.json"),
      systemPrompt: `You are ${agent.name} (${agent.role}). ${agent.summary}`,
    });
    return c.json({ taskId: task.id, status: task.status }, 201);
  });

  app.post("/browser/:agentId/take-over", (c) => {
    const state = wallLock.takeOver(c.req.param("agentId") as AgentId);
    return c.json({ agentId: state.agentId, controlState: state.controlState });
  });

  app.post("/browser/:agentId/hand-back", (c) => {
    const state = wallLock.handBack(c.req.param("agentId") as AgentId);
    return c.json({ agentId: state.agentId, controlState: state.controlState });
  });

  app.post("/wifi-upload/session", async (c) => {
    const body = (await c.req.json()) as { productId: string; roundId: string };
    const targetDir = path.join(os.homedir(), "Nirmaan", "products", body.productId, "captures");
    const session = await wifiUploader.createSession(body.productId, body.roundId, targetDir);
    return c.json({ session }, 201);
  });

  app.post("/sync/flush", async (c) => {
    const result = await outbox.flushNow();
    return c.json({ result });
  });

  const port = opts?.port ?? Number(process.env.NIRMAAN_DAEMON_PORT ?? 47821);
  const server = serve({ fetch: app.fetch, port, hostname: "127.0.0.1" }, () => {
    const endpoint = {
      url: `http://127.0.0.1:${port}`,
      token: bootToken,
      pid: process.pid,
      startedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(dataDir, "endpoint.json"), JSON.stringify(endpoint, null, 2), { mode: 0o600 });
    console.log(`Nirmaan Daemon ready on ${endpoint.url} (pid=${process.pid})`);
  });

  return { app, server, bootToken, localDb, wallLock, engine, outbox, wifiUploader };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startNirmaanDaemon();
}
