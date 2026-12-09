import { beforeEach, describe, expect, it } from "vitest";
import { createNodeSqliteClient } from "../src/db/client.js";
import { runMigrationsAndSeed } from "../src/db/migrate.js";
import { createApp } from "../src/worker-entry.js";

describe("Nirmaan Cloud WM API (Real SQLite Integration)", () => {
  let app: ReturnType<typeof createApp>;
  let token = "";

  async function req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await app.request(path, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  }

  beforeEach(async () => {
    const db = await createNodeSqliteClient(":memory:");
    await runMigrationsAndSeed(db);
    app = createApp({ db, adminSecret: "test-admin" });
    token = "";

    const setup = await req("POST", "/auth/setup-code", { label: "arch-laptop" }, { "x-nirmaan-admin-secret": "test-admin" });
    expect(setup.status).toBe(201);
    const pair = await req("POST", "/auth/pair", { code: setup.json.code, deviceName: "Saieshwar Arch" });
    expect(pair.status).toBe(201);
    token = pair.json.token;
  });

  it("blocks unauthenticated requests and revokes device tokens cleanly", async () => {
    const prev = token;
    token = "";
    const denied = await req("GET", "/products");
    expect(denied.status).toBe(401);

    token = prev;
    const devs = await req("GET", "/auth/devices");
    expect(devs.json.devices).toHaveLength(1);
    const devId = devs.json.devices[0].id;

    const rev = await req("POST", `/auth/devices/${devId}/revoke`);
    expect(rev.status).toBe(200);
    const afterRevoke = await req("GET", "/products");
    expect(afterRevoke.status).toBe(401);
  });

  it("enforces Idempotency-Key deduplication and rejects payload mismatch", async () => {
    const key = "idem_create_prod_1";
    const r1 = await req("POST", "/products", { name: "Smart Kettle", idea: "Temperature controlled kettle" }, { "idempotency-key": key });
    expect(r1.status).toBe(201);
    const r2 = await req("POST", "/products", { name: "Smart Kettle", idea: "Temperature controlled kettle" }, { "idempotency-key": key });
    expect(r2.status).toBe(201);
    expect(r2.json.id).toBe(r1.json.id);

    const conflict = await req("POST", "/products", { name: "Different Name", idea: "Different" }, { "idempotency-key": key });
    expect(conflict.status).toBe(409);
  });

  it("runs pitch -> greenlight -> submit -> approve -> auto-start -> inter-agent CR stale marking -> v2 spawn", async () => {
    // 1. Mira pitches a product -> waits in Greenlights
    const pitched = await req("POST", "/products", {
      name: "Foldable Induction Cooktop",
      idea: "Compact 1800W induction cooktop for Indian studio kitchens",
      targetPrice: 2499,
      hasElectronics: true,
      status: "pitch",
    });
    expect(pitched.status).toBe(201);
    const needs1 = await req("GET", "/needs-me");
    expect(needs1.json.greenlights).toHaveLength(1);

    // 2. Founder greenlights -> creates confirmed Round 1
    const gl = await req("POST", `/products/${pitched.json.id}/greenlight`);
    expect(gl.status).toBe(200);
    const roundId = gl.json.roundId as string;

    // 3. Cannot approve before submit
    const badDec = await req("POST", `/rounds/${roundId}/decision`, { kind: "approve" });
    expect(badDec.status).toBe(409);

    // Submit running round -> approve
    const sub = await req("POST", `/rounds/${roundId}/submit`, {
      summary: "20 competitors scanned on Amazon.in/Flipkart; BIS IS 302 required.",
      costInr: 42,
      durationSec: 600,
    });
    expect(sub.status).toBe(200);

    // Approve Research -> Balanced 90% auto-starts Design from Handoff!
    const approved = await req("POST", `/rounds/${roundId}/decision`, {
      kind: "approve",
      handoffContent: "Target ₹2,499, 1800W, BIS certified, prioritize low fan noise.",
    });
    expect(approved.status).toBe(200);
    expect(approved.json.nextStageId).toBeTruthy();
    expect(approved.json.nextRoundId).toBeTruthy();

    // Cross-department Change Request requires 1-tap founder approval, then marks downstream stale
    const detail = await req("GET", `/products/${pitched.json.id}`);
    const stages = detail.json.stages as Array<{ id: string; key: string }>;
    const researchStage = stages.find((s) => s.key === "research")!;
    const designStage = stages.find((s) => s.key === "design")!;

    const cr = await req("POST", "/change-requests", {
      productId: pitched.json.id,
      fromStageId: designStage.id,
      toStageId: researchStage.id,
      fromAgentId: "design",
      toAgentId: "research",
      reason: "Need BIS coil spacing constraint check",
    });
    expect(cr.status).toBe(201);
    const crDec = await req("POST", `/change-requests/${cr.json.id}/decision`, { accept: true });
    expect(crDec.status).toBe(200);
    expect(crDec.json.staleStageIds).toContain(designStage.id);

    // Spawn v2 child product
    const v2 = await req("POST", `/products/${pitched.json.id}/spawn-v2`, {
      reason: "Add detachable power cord based on v1 reviews",
    });
    expect(v2.status).toBe(201);
    expect(v2.json.parentProductId).toBe(pitched.json.id);
  });

  it("supports Founder Constraints, Stall Alerts, Compute Cap Breaker, Studio Library, and Telegram CEO Bot", async () => {
    const prod = await req("POST", "/products", { name: "Steel Bottle", idea: "Insulated 750ml bottle", targetPrice: 699 });
    const pid = prod.json.id as string;

    // Lock & toggle Founder Constraint
    const cst = await req("POST", "/constraints", {
      productId: pid,
      scope: "cad_param",
      targetKey: "wallThicknessMm",
      lockedValue: 1.8,
      note: "Keep dent resistant",
    });
    expect(cst.status).toBe(201);
    const unlocked = await req("POST", `/constraints/${cst.json.id}/toggle`);
    expect(unlocked.json.locked).toBe(false);

    // Spawn async task & trigger Stall Alert + Hand-Back
    const tsk = await req("POST", "/tasks", { productId: pid, agentId: "design", title: "Generate cap threads" });
    const stl = await req("POST", "/stalls", {
      productId: pid,
      taskId: tsk.json.id,
      agentId: "design",
      reason: "repeated_dfm_fail",
      blockerSummary: "Thread clearance failed Neel 3x",
      attemptedFixes: ["Pitch 2.0mm", "Pitch 2.5mm"],
      jumpIn: { route: "surfaces", surface: "cad_studio", productId: pid },
    });
    expect(stl.status).toBe(201);
    const hb = await req("POST", `/stalls/${stl.json.id}/hand-back`, { note: "Adjusted lead-in chamfer" });
    expect(hb.json.status).toBe("resolved_handed_back");

    // Compute Cap circuit breaker
    await req("PUT", "/charter", { dailyComputeCapInr: 100 });
    await req("PATCH", `/tasks/${tsk.json.id}`, { costInr: 120 });
    const tick = await req("POST", "/orchestrator/tick");
    expect(tick.json.report.computeCapExceeded).toBe(true);

    // Studio Library & Ops Ledger
    const vnd = await req("POST", "/studio-library/vendors", { name: "Rajkot Steel Works", city: "Rajkot", moq: 500 });
    expect(vnd.status).toBe(201);
    const mat = await req("POST", "/studio-library/materials", { name: "SS304 Sheet", unitCostInr: 245, hsnCode: "7219", gstPct: 18 });
    expect(mat.status).toBe(201);
    await req("POST", "/ops/ledger", { entryType: "vendor_bill", amountInr: -50000, gstInr: 9000, bookedDate: "2026-12-09" });
    const ledger = await req("GET", "/ops/ledger");
    expect(ledger.json.summary.totalGstInr).toBe(9000);

    // Telegram CEO Bot inline action approval + /pause
    const act = await req("POST", "/actions", {
      productId: pid,
      agentId: "procurement",
      kind: "email",
      title: "Send RFQ to Rajkot Steel Works",
      payload: { to: "sales@rajkotsteel.in" },
      idempotencyKey: "rfq_rajkot_1",
    });
    expect(act.status).toBe(201);
    const tgApprove = await req("POST", "/webhooks/telegram", {
      callback_query: { id: "cb1", data: `approve_action:${act.json.id}` },
    });
    expect(tgApprove.json.handled).toBe("approve_action");
    const tgPause = await req("POST", "/webhooks/telegram", { message: { text: "/pause" } });
    expect(tgPause.json.ok).toBe(true);
    const charterAfter = await req("GET", "/charter");
    expect(charterAfter.json.charter.globalPaused).toBe(true);
  });
});
