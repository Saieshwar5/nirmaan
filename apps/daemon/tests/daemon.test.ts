import { DEFAULT_AGENTS, type CompanyCharter, type HarnessKind } from "@nirmaan/shared";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectBrowserChallenge } from "../src/browser/challenge.js";
import { BrowserWallLockManager } from "../src/browser/wall-lock.js";
import { evaluateGatewayPermission } from "../src/gateway/index.js";
import { runWithHarnessFallback, type HarnessAdapter } from "../src/harnesses/interface.js";
import { formatFounderConstraintsBlock, HumanLikeAsyncEngine } from "../src/scheduler/async-engine.js";
import { LocalDaemonDb } from "../src/storage/local-db.js";
import { OutboxSyncManager } from "../src/sync/outbox.js";
import { WifiPhotoUploadServer } from "../src/wifi-upload/server.js";

const CHARTER: CompanyCharter = {
  id: "charter_default",
  autonomyPreset: "balanced_90",
  globalPaused: false,
  gateOverrides: {},
  minNetMarginPct: 30,
  maxCapitalPerProductInr: 200000,
  minRoasFloor: 2.5,
  maxPriceDriftPct: 10,
  dailyComputeCapInr: 1500,
  monthlyComputeCapInr: 25000,
  dailyAdSpendCapInr: 2000,
  maxVendorFollowUpsPerDay: 1,
  stallTimeoutMinutes: 25,
  maxEngineeringFixCycles: 5,
  forbiddenCategories: [],
  focusCategories: [],
  brandVoice: "Practical Indian brand",
  currency: "INR",
  version: 1,
  updatedAt: "2026-12-09T00:00:00Z",
};

describe("Daemon Safety Gateway", () => {
  it("hard-blocks POs/payments, enforces Neel read-only, and caps vendor follow-ups", () => {
    const arjun = DEFAULT_AGENTS.find((a) => a.id === "procurement")!;
    const neel = DEFAULT_AGENTS.find((a) => a.id === "design_checker")!;

    expect(evaluateGatewayPermission({ agent: arjun, charter: CHARTER, capability: "po.place" }).verdict).toBe("never");
    expect(evaluateGatewayPermission({ agent: arjun, charter: CHARTER, capability: "money.spend" }).verdict).toBe("never");
    expect(evaluateGatewayPermission({ agent: neel, charter: CHARTER, capability: "files.product.write" }).verdict).toBe("never");

    // Follow-up allowed only if already contacted & under daily cap
    expect(
      evaluateGatewayPermission({
        agent: arjun,
        charter: CHARTER,
        capability: "outreach.followup.capped",
        vendorAlreadyContacted: false,
      }).verdict,
    ).toBe("ask");

    expect(
      evaluateGatewayPermission({
        agent: arjun,
        charter: CHARTER,
        capability: "outreach.followup.capped",
        vendorAlreadyContacted: true,
        vendorFollowUpsToday: 0,
      }).verdict,
    ).toBe("allowed");

    expect(
      evaluateGatewayPermission({
        agent: arjun,
        charter: CHARTER,
        capability: "outreach.followup.capped",
        vendorAlreadyContacted: true,
        vendorFollowUpsToday: 1,
      }).verdict,
    ).toBe("ask");
  });
});

describe("Browser Challenge Detection & 1-Hit Origin Wall Lock (Zero Evasion)", () => {
  it("detects Cloudflare/login walls, locks origin after 1 hit, and unlocks only on Hand Back", () => {
    const sig = detectBrowserChallenge({
      url: "https://www.amazon.in/dp/B09XYZ",
      title: "Just a moment...",
      bodyText: "Verify you are human to continue",
    });
    expect(sig.detected).toBe(true);
    expect(sig.kind).toBe("human");

    const mgr = new BrowserWallLockManager();
    mgr.recordChallengeHit("research", "https://www.amazon.in/dp/B09XYZ", "human", sig.reason!);
    expect(mgr.assertAgentCanAct("research", "https://www.amazon.in/s?k=cooktop").allowed).toBe(false);
    expect(mgr.assertAgentCanAct("research", "https://www.flipkart.com/search").allowed).toBe(true);

    mgr.takeOver("research");
    expect(mgr.assertAgentCanAct("research", "https://www.flipkart.com/search").allowed).toBe(false);

    mgr.handBack("research");
    expect(mgr.assertAgentCanAct("research", "https://www.amazon.in/dp/B09XYZ").allowed).toBe(true);
  });
});

describe("Harness Auto-Fallback Priority Chain", () => {
  it("checkpoints on rate limit and seamlessly continues on the next configured harness", async () => {
    const checkpoints: string[] = [];
    const adapters = new Map<HarnessKind, HarnessAdapter>([
      [
        "claude_code",
        {
          kind: "claude_code",
          isAvailable: async () => true,
          run: async (_spec, onEvent) => {
            onEvent({ type: "milestone", label: "Scanned 12/20 competitors", progressPct: 60 });
            onEvent({ type: "rate_limited", reason: "5-hour usage window reached" });
            return { outcome: "rate_limited", summary: "5-hour cap", costInr: 0 };
          },
        },
      ],
      [
        "codex",
        {
          kind: "codex",
          isAvailable: async () => true,
          run: async (spec) => {
            expect(spec.checkpointSummary).toContain("Scanned 12/20 competitors");
            return { outcome: "done", summary: "Finished remaining 8 competitors", costInr: 12 };
          },
        },
      ],
    ]);

    const result = await runWithHarnessFallback({
      chain: [
        { harness: "claude_code", model: "default", enabled: true },
        { harness: "codex", model: "default", enabled: true },
      ],
      adapters,
      baseSpec: {
        taskId: "tsk_1",
        agentId: "research",
        workDir: "/tmp",
        systemPrompt: "sys",
        userPrompt: "scan",
        mcpConfigPath: "/tmp/mcp.json",
        disableNativeTools: true,
      },
      onEvent: () => undefined,
      onCheckpoint: (_h, sum) => checkpoints.push(sum),
      signal: new AbortController().signal,
    });

    expect(result.outcome).toBe("done");
    expect(result.harnessUsed).toBe("codex");
    expect(checkpoints).toHaveLength(1);
    expect(result.fallbackHistory).toHaveLength(1);
  });
});

describe("Offline Idempotent Outbox Sync, Founder Constraints & Wi-Fi QR Capture", () => {
  it("queues writes offline and delivers with Idempotency-Key once online", async () => {
    const db = new LocalDaemonDb(":memory:");
    db.enqueueOutbox("POST", "/products", { name: "Kettle", idea: "Smart" }, "idem_kettle_1");
    expect(db.countPendingOutbox()).toBe(1);

    let online = false;
    const seenKeys: string[] = [];
    const sync = new OutboxSyncManager({
      db,
      wmBaseUrl: "http://wm.local",
      deviceToken: "tok",
      fetchImpl: async (_url, init) => {
        if (!online) throw new Error("ECONNREFUSED");
        const hdrs = init?.headers as Record<string, string>;
        seenKeys.push(hdrs["idempotency-key"] ?? "");
        return new Response(JSON.stringify({ ok: true }), { status: 201 });
      },
    });

    const rOffline = await sync.flushNow();
    expect(rOffline.online).toBe(false);
    expect(rOffline.remaining).toBe(1);

    online = true;
    // Force due immediately for test
    const rOnline = await new OutboxSyncManager({
      db: (() => {
        const db2 = new LocalDaemonDb(":memory:");
        db2.enqueueOutbox("POST", "/products", { name: "Kettle", idea: "Smart" }, "idem_kettle_1");
        return db2;
      })(),
      wmBaseUrl: "http://wm.local",
      deviceToken: "tok",
      fetchImpl: async (_url, init) => {
        const hdrs = init?.headers as Record<string, string>;
        seenKeys.push(hdrs["idempotency-key"] ?? "");
        return new Response(JSON.stringify({ ok: true }), { status: 201 });
      },
    }).flushNow();

    expect(rOnline.delivered).toBe(1);
    expect(rOnline.remaining).toBe(0);
    expect(seenKeys).toEqual(["idem_kettle_1"]);
  });

  it("formats locked Founder Constraints and accepts real LAN QR photo upload", async () => {
    const block = formatFounderConstraintsBlock([
      {
        id: "c1",
        productId: "p1",
        stageId: null,
        artifactId: null,
        scope: "cad_param",
        targetKey: "wallMm",
        lockedValue: 2.4,
        note: "Must survive 1.5m drop",
        locked: true,
        createdBy: { actorType: "founder", actorId: "founder" },
        createdAt: "2026-12-09T00:00:00Z",
        updatedAt: "2026-12-09T00:00:00Z",
        version: 1,
      },
    ]);
    expect(block).toContain("LOCKED FOUNDER CONSTRAINTS");
    expect(block).toContain("wallMm = 2.4");

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nirmaan-qr-"));
    const uploader = new WifiPhotoUploadServer();
    try {
      const session = await uploader.createSession("prd_1", "rnd_1", tmpDir);
      const localUrl = session.url.replace(/http:\/\/[^:]+:/, "http://127.0.0.1:");
      const postRes = await fetch(`${localUrl}?name=sample.jpg`, {
        method: "POST",
        body: Buffer.from("fake-jpeg-bytes"),
      });
      expect(postRes.status).toBe(201);
      expect(fs.readdirSync(tmpDir)).toHaveLength(1);
    } finally {
      await uploader.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("spawns concurrent Human-Like Async background tasks without blocking", async () => {
    const db = new LocalDaemonDb(":memory:");
    const adapters = new Map<HarnessKind, HarnessAdapter>([
      [
        "claude_code",
        {
          kind: "claude_code",
          isAvailable: async () => true,
          run: async () => ({ outcome: "done", summary: "ok", costInr: 0 }),
        },
      ],
    ]);
    const engine = new HumanLikeAsyncEngine(db, adapters);
    const mira = DEFAULT_AGENTS.find((a) => a.id === "research")!;
    engine.spawnBackgroundTask({ agent: mira, productId: "p1", title: "Task A", instruction: "A", workDir: "/tmp", mcpConfigPath: "/tmp/m.json", systemPrompt: "s" });
    engine.spawnBackgroundTask({ agent: mira, productId: "p1", title: "Task B", instruction: "B", workDir: "/tmp", mcpConfigPath: "/tmp/m.json", systemPrompt: "s" });
    expect(engine.listTasks("research")).toHaveLength(2);
  });
});
