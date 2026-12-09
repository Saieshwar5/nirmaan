import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso } from "../db/client.js";

const VendorSchema = z.object({
  name: z.string().min(1),
  category: z.string().default("general"),
  city: z.string().default(""),
  email: z.string().default(""),
  whatsapp: z.string().default(""),
  moq: z.number().int().min(0).default(0),
  leadTimeDays: z.number().int().min(0).default(0),
  rating: z.number().min(0).max(5).default(0),
  notes: z.string().default(""),
});

const MaterialSchema = z.object({
  name: z.string().min(1),
  category: z.string().default("material"),
  unit: z.string().default("kg"),
  unitCostInr: z.number().min(0),
  hsnCode: z.string().default(""),
  gstPct: z.number().min(0).max(28).default(18),
  sourceNote: z.string().default(""),
});

const LedgerEntrySchema = z.object({
  productId: z.string().nullable().optional(),
  entryType: z.enum(["vendor_bill", "marketplace_settlement", "gst_credit", "ad_spend", "freight", "other"]),
  amountInr: z.number(),
  gstInr: z.number().default(0),
  counterparty: z.string().default(""),
  reference: z.string().default(""),
  bookedDate: z.string().min(8),
});

const ArtifactConfirmSchema = z.object({
  productId: z.string().min(1),
  stageId: z.string().min(1),
  roundId: z.string().min(1),
  kind: z.string().min(1),
  title: z.string().min(1),
  storageKey: z.string().min(1),
  mime: z.string().default("application/octet-stream"),
  sizeBytes: z.number().int().min(0).default(0),
  sourceUrl: z.string().nullable().optional(),
  licenceNote: z.string().nullable().optional(),
});

export function createLibraryAndOpsRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  // Cloud Studio Library: Shared Vendors & Shared Material Cost DB
  app.get("/studio-library/vendors", async (c) => {
    const { db } = c.get("runtime");
    const vendors = await db.all("SELECT * FROM studio_vendors WHERE deleted_at IS NULL ORDER BY rating DESC, name ASC");
    return c.json({ vendors });
  });

  app.post("/studio-library/vendors", async (c) => {
    const { db } = c.get("runtime");
    const parsed = VendorSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid vendor.", parsed.error.flatten());
    const id = newId("vnd");
    const now = nowIso();
    await db.run(
      `INSERT INTO studio_vendors (id, name, category, city, email, whatsapp, moq, lead_time_days, rating, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        parsed.data.name,
        parsed.data.category,
        parsed.data.city,
        parsed.data.email,
        parsed.data.whatsapp,
        parsed.data.moq,
        parsed.data.leadTimeDays,
        parsed.data.rating,
        parsed.data.notes,
        now,
        now,
      ],
    );
    return c.json({ id, ...parsed.data }, 201);
  });

  app.get("/studio-library/materials", async (c) => {
    const { db } = c.get("runtime");
    const materials = await db.all("SELECT * FROM studio_materials WHERE deleted_at IS NULL ORDER BY name ASC");
    return c.json({ materials });
  });

  app.post("/studio-library/materials", async (c) => {
    const { db } = c.get("runtime");
    const parsed = MaterialSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid material.", parsed.error.flatten());
    const id = newId("mat");
    const now = nowIso();
    await db.run(
      `INSERT INTO studio_materials (id, name, category, unit, unit_cost_inr, hsn_code, gst_pct, source_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        parsed.data.name,
        parsed.data.category,
        parsed.data.unit,
        parsed.data.unitCostInr,
        parsed.data.hsnCode,
        parsed.data.gstPct,
        parsed.data.sourceNote,
        now,
        now,
      ],
    );
    return c.json({ id, ...parsed.data }, 201);
  });

  // Post-Launch Operations: Inventory, Shipments & GST/CA Ledger
  app.get("/ops/inventory", async (c) => {
    const { db } = c.get("runtime");
    const skus = await db.all("SELECT * FROM inventory_skus WHERE deleted_at IS NULL ORDER BY on_hand ASC");
    return c.json({ skus });
  });

  app.get("/ops/shipments", async (c) => {
    const { db } = c.get("runtime");
    const shipments = await db.all("SELECT * FROM shipments WHERE deleted_at IS NULL ORDER BY updated_at DESC");
    return c.json({ shipments });
  });

  app.get("/ops/ledger", async (c) => {
    const { db } = c.get("runtime");
    const entries = await db.all<{ amount_inr: number; gst_inr: number; entry_type: string }>(
      "SELECT * FROM ledger_entries WHERE deleted_at IS NULL ORDER BY booked_date DESC LIMIT 200",
    );
    const totalGstInr = entries.reduce((sum, e) => sum + Number(e.gst_inr ?? 0), 0);
    const netCashInr = entries.reduce((sum, e) => sum + Number(e.amount_inr ?? 0), 0);
    return c.json({ entries, summary: { totalGstInr, netCashInr } });
  });

  app.post("/ops/ledger", async (c) => {
    const { db } = c.get("runtime");
    const parsed = LedgerEntrySchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid ledger entry.", parsed.error.flatten());
    const id = newId("ldg");
    const now = nowIso();
    await db.run(
      `INSERT INTO ledger_entries (id, product_id, entry_type, amount_inr, gst_inr, counterparty, reference, booked_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        parsed.data.productId ?? null,
        parsed.data.entryType,
        parsed.data.amountInr,
        parsed.data.gstInr,
        parsed.data.counterparty,
        parsed.data.reference,
        parsed.data.bookedDate,
        now,
        now,
      ],
    );
    return c.json({ id, createdAt: now }, 201);
  });

  // Artifacts + R2 direct upload/download contract
  app.post("/artifacts/upload-url", async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { productId?: string; filename?: string; mime?: string };
    const safeName = (body.filename ?? "file.bin").replace(/[^a-zA-Z0-9._-]/g, "_");
    const storageKey = `products/${body.productId ?? "misc"}/${newId("obj")}-${safeName}`;
    return c.json({ storageKey, uploadPath: `/artifacts/object/${encodeURIComponent(storageKey)}` });
  });

  app.put("/artifacts/object/:key", async (c) => {
    const { artifactsBucket } = c.get("runtime");
    const storageKey = decodeURIComponent(c.req.param("key"));
    const buf = await c.req.arrayBuffer();
    if (artifactsBucket) {
      await artifactsBucket.put(storageKey, buf, {
        httpMetadata: { contentType: c.req.header("content-type") ?? "application/octet-stream" },
      });
    }
    return c.json({ ok: true, storageKey, sizeBytes: buf.byteLength });
  });

  app.post("/artifacts", async (c) => {
    const { db } = c.get("runtime");
    const parsed = ArtifactConfirmSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid artifact payload.", parsed.error.flatten());
    const id = newId("art");
    const now = nowIso();
    await db.batch([
      {
        sql: `INSERT INTO artifacts (id, product_id, stage_id, round_id, kind, title, storage_key, mime, size_bytes, source_url, licence_note, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?)`,
        params: [
          id,
          parsed.data.productId,
          parsed.data.stageId,
          parsed.data.roundId,
          parsed.data.kind,
          parsed.data.title,
          parsed.data.storageKey,
          parsed.data.mime,
          parsed.data.sizeBytes,
          parsed.data.sourceUrl ?? null,
          parsed.data.licenceNote ?? null,
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId: parsed.data.productId,
        stageId: parsed.data.stageId,
        roundId: parsed.data.roundId,
        eventType: "artifact.added",
        summary: `Added artifact "${parsed.data.title}" (${parsed.data.kind})`,
        data: { artifactId: id },
        createdAt: now,
      }),
    ]);
    return c.json({ id, storageKey: parsed.data.storageKey }, 201);
  });

  app.get("/activity", async (c) => {
    const { db } = c.get("runtime");
    const limit = Math.min(Number(c.req.query("limit") ?? 50), 200);
    const tier = c.req.query("tier");
    const rows = tier
      ? await db.all("SELECT * FROM activity WHERE tier = ? ORDER BY created_at DESC LIMIT ?", [tier, limit])
      : await db.all("SELECT * FROM activity ORDER BY created_at DESC LIMIT ?", [limit]);
    return c.json({ activity: rows });
  });

  app.get("/changes", async (c) => {
    const { db } = c.get("runtime");
    const since = c.req.query("since") ?? "1970-01-01T00:00:00.000Z";
    const events = await db.all(
      "SELECT * FROM activity WHERE created_at > ? ORDER BY created_at ASC LIMIT 200",
      [since],
    );
    return c.json({ since, cursor: nowIso(), events });
  });

  app.get("/backups/export", async (c) => {
    const { db } = c.get("runtime");
    const tables = [
      "company_charter",
      "directives",
      "triggers_schedules",
      "products",
      "stages",
      "rounds",
      "tasks",
      "artifacts",
      "founder_constraints",
      "stall_alerts",
      "dossiers",
      "handoffs",
      "decisions",
      "actions",
      "change_requests",
      "consults",
      "studio_vendors",
      "studio_materials",
      "inventory_skus",
      "shipments",
      "ledger_entries",
      "activity",
    ];
    const snapshot: Record<string, unknown[]> = {};
    for (const t of tables) {
      snapshot[t] = await db.all(`SELECT * FROM ${t}`);
    }
    return c.json({ exportedAt: nowIso(), schemaVersion: 1, tables: snapshot });
  });

  return app;
}
