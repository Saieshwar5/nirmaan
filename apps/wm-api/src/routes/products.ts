import { CreateProductInputSchema, type StageStatus } from "@nirmaan/shared";
import { Hono } from "hono";
import { z } from "zod";
import { activityStmt, badRequest, type WmAppVariables } from "../auth/middleware.js";
import { newId, nowIso, type SqlStatement } from "../db/client.js";
import { DEFAULT_STAGES } from "../db/migrate.js";

const DossierUpdateSchema = z.object({
  markdown: z.string(),
  sections: z.record(z.string(), z.unknown()).default({}),
  editedByOwner: z.boolean().default(true),
});

function slugify(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
  return `${base || "product"}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createProductRoutes(): Hono<{ Variables: WmAppVariables }> {
  const app = new Hono<{ Variables: WmAppVariables }>();

  app.get("/products", async (c) => {
    const { db } = c.get("runtime");
    const products = await db.all(
      "SELECT * FROM products WHERE deleted_at IS NULL ORDER BY updated_at DESC",
    );
    const stages = await db.all(
      "SELECT * FROM stages WHERE deleted_at IS NULL ORDER BY stage_order ASC",
    );
    const stagesByProduct = new Map<string, unknown[]>();
    for (const st of stages) {
      const pid = String(st.product_id);
      const list = stagesByProduct.get(pid) ?? [];
      list.push(st);
      stagesByProduct.set(pid, list);
    }
    return c.json({
      products: products.map((p) => ({ ...p, stages: stagesByProduct.get(String(p.id)) ?? [] })),
    });
  });

  app.post("/products", async (c) => {
    const { db } = c.get("runtime");
    const parsed = CreateProductInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid product payload.", parsed.error.flatten());

    const now = nowIso();
    const productId = newId("prd");
    const slug = slugify(parsed.data.name);
    const dossierId = newId("dos");
    const stmts: SqlStatement[] = [];
    let firstStageId = "";

    const stageEntries = DEFAULT_STAGES.map((tpl, idx) => {
      const stageId = newId("stg");
      if (idx === 0) firstStageId = stageId;
      const status: StageStatus = idx === 0 && parsed.data.status === "active" ? "briefing" : "not_started";
      return { ...tpl, id: stageId, status };
    });

    stmts.push({
      sql: `INSERT INTO products (id, name, slug, idea, target_customer, target_price, currency, has_electronics, status, parent_product_id, current_stage_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        productId,
        parsed.data.name,
        slug,
        parsed.data.idea,
        parsed.data.targetCustomer,
        parsed.data.targetPrice,
        parsed.data.currency,
        parsed.data.hasElectronics ? 1 : 0,
        parsed.data.status,
        parsed.data.parentProductId ?? null,
        firstStageId,
        now,
        now,
      ],
    });

    for (const s of stageEntries) {
      stmts.push({
        sql: `INSERT INTO stages (id, product_id, key, label, stage_order, owner_agent_id, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [s.id, productId, s.key, s.label, s.order, s.ownerAgentId, s.status, now, now],
      });
    }

    const initialMarkdown = `# ${parsed.data.name}\n\n**Idea:** ${parsed.data.idea}\n**Target Customer:** ${parsed.data.targetCustomer || "TBD"}\n**Target Price:** ${parsed.data.currency} ${parsed.data.targetPrice}\n`;
    stmts.push({
      sql: `INSERT INTO dossiers (id, product_id, markdown, sections_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      params: [
        dossierId,
        productId,
        initialMarkdown,
        JSON.stringify({ researchQuestion: parsed.data.researchQuestion }),
        now,
        now,
      ],
    });

    if (parsed.data.status === "active") {
      stmts.push({
        sql: `INSERT INTO rounds (id, stage_id, round_number, status, brief_json, created_at, updated_at)
              VALUES (?, ?, 1, 'draft_brief', ?, ?, ?)`,
        params: [
          newId("rnd"),
          firstStageId,
          JSON.stringify({
            goal: parsed.data.researchQuestion || `Research market opportunity for ${parsed.data.name}`,
            scope: parsed.data.idea,
            sources: ["Amazon.in", "Flipkart", "Exa", "Parallel"],
            acceptanceCriteria: [
              "At least 15 competitors with source URLs",
              "Top customer complaint clusters with counts",
              "Price-band recommendation & compliance flags",
            ],
            budgetMinutes: 45,
            budgetInr: 250,
          }),
          now,
          now,
        ],
      });
    }

    stmts.push(
      activityStmt({
        id: newId("act"),
        productId,
        stageId: firstStageId,
        tier: parsed.data.status === "pitch" ? "p1_digest" : "p2_silent",
        eventType: parsed.data.status === "pitch" ? "product.pitched" : "product.created",
        summary: `${parsed.data.status === "pitch" ? "Pitched" : "Created"} product "${parsed.data.name}"`,
        data: { productId, slug },
        createdAt: now,
      }),
    );

    await db.batch(stmts);
    return c.json({ id: productId, slug, currentStageId: firstStageId, stages: stageEntries }, 201);
  });

  app.post("/products/:id/greenlight", async (c) => {
    const { db } = c.get("runtime");
    const productId = c.req.param("id");
    const product = await db.first<{ id: string; name: string; idea: string; status: string; current_stage_id: string }>(
      "SELECT id, name, idea, status, current_stage_id FROM products WHERE id = ? AND deleted_at IS NULL",
      [productId],
    );
    if (!product) return c.json({ error: "NOT_FOUND" }, 404);

    const now = nowIso();
    const roundId = newId("rnd");
    await db.batch([
      { sql: "UPDATE products SET status = 'active', version = version + 1, updated_at = ? WHERE id = ?", params: [now, productId] },
      { sql: "UPDATE stages SET status = 'working', version = version + 1, updated_at = ? WHERE id = ?", params: [now, product.current_stage_id] },
      {
        sql: `INSERT INTO rounds (id, stage_id, round_number, status, brief_json, created_at, updated_at)
              VALUES (?, ?, 1, 'running', ?, ?, ?)`,
        params: [
          roundId,
          product.current_stage_id,
          JSON.stringify({
            goal: `Deep research for greenlit product: ${product.name}`,
            scope: product.idea,
            sources: ["Amazon.in", "Flipkart", "Exa"],
            acceptanceCriteria: ["15+ competitors with URLs", "Complaint clusters", "Compliance & margin notes"],
            budgetMinutes: 45,
            budgetInr: 250,
          }),
          now,
          now,
        ],
      },
      activityStmt({
        id: newId("act"),
        productId,
        stageId: product.current_stage_id,
        roundId,
        tier: "p1_digest",
        eventType: "product.greenlit",
        summary: `Founder greenlit "${product.name}" — Research Round 1 started`,
        createdAt: now,
      }),
    ]);

    return c.json({ productId, status: "active", roundId });
  });

  app.post("/products/:id/spawn-v2", async (c) => {
    const { db } = c.get("runtime");
    const parentId = c.req.param("id");
    const parent = await db.first<Record<string, unknown>>(
      "SELECT * FROM products WHERE id = ? AND deleted_at IS NULL",
      [parentId],
    );
    if (!parent) return c.json({ error: "NOT_FOUND" }, 404);
    const parentDossier = await db.first<{ markdown: string }>(
      "SELECT markdown FROM dossiers WHERE product_id = ?",
      [parentId],
    );
    const body = (await c.req.json().catch(() => ({}))) as { reason?: string };

    const now = nowIso();
    const v2Id = newId("prd");
    const v2Name = `${String(parent.name)} v2`;
    const firstStageId = newId("stg");
    const stmts: SqlStatement[] = [
      {
        sql: `INSERT INTO products (id, name, slug, idea, target_customer, target_price, currency, has_electronics, status, parent_product_id, current_stage_id, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
        params: [
          v2Id,
          v2Name,
          slugify(v2Name),
          `${String(parent.idea)} | v2 upgrades: ${body.reason ?? "Customer feedback iteration"}`,
          String(parent.target_customer ?? ""),
          Number(parent.target_price ?? 0),
          String(parent.currency ?? "INR"),
          Number(parent.has_electronics ?? 0),
          parentId,
          firstStageId,
          now,
          now,
        ],
      },
    ];

    DEFAULT_STAGES.forEach((tpl, idx) => {
      stmts.push({
        sql: `INSERT INTO stages (id, product_id, key, label, stage_order, owner_agent_id, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          idx === 0 ? firstStageId : newId("stg"),
          v2Id,
          tpl.key,
          tpl.label,
          tpl.order,
          tpl.ownerAgentId,
          idx === 0 ? "briefing" : "not_started",
          now,
          now,
        ],
      });
    });

    stmts.push({
      sql: `INSERT INTO dossiers (id, product_id, markdown, sections_json, created_at, updated_at)
            VALUES (?, ?, ?, '{}', ?, ?)`,
      params: [
        newId("dos"),
        v2Id,
        `# ${v2Name}\n\nInherited from v1 (${parentId}).\n\n## v2 Focus\n${body.reason ?? "Improve based on launch reviews."}\n\n---\n${parentDossier?.markdown ?? ""}`,
        now,
        now,
      ],
    });
    stmts.push(
      activityStmt({
        id: newId("act"),
        productId: v2Id,
        tier: "p1_digest",
        eventType: "product.v2_spawned",
        summary: `Spawned v2 product "${v2Name}" from ${parentId}`,
        data: { parentProductId: parentId, v2Id },
        createdAt: now,
      }),
    );

    await db.batch(stmts);
    return c.json({ id: v2Id, name: v2Name, parentProductId: parentId, currentStageId: firstStageId }, 201);
  });

  app.get("/products/:id", async (c) => {
    const { db } = c.get("runtime");
    const id = c.req.param("id");
    const product = await db.first("SELECT * FROM products WHERE id = ? AND deleted_at IS NULL", [id]);
    if (!product) return c.json({ error: "NOT_FOUND" }, 404);
    const [stages, rounds, dossier, handoffs, constraints, artifacts] = await Promise.all([
      db.all("SELECT * FROM stages WHERE product_id = ? AND deleted_at IS NULL ORDER BY stage_order ASC", [id]),
      db.all(`SELECT r.* FROM rounds r JOIN stages s ON r.stage_id = s.id WHERE s.product_id = ? AND r.deleted_at IS NULL ORDER BY r.round_number ASC`, [id]),
      db.first("SELECT * FROM dossiers WHERE product_id = ?", [id]),
      db.all("SELECT * FROM handoffs WHERE product_id = ? ORDER BY created_at DESC", [id]),
      db.all("SELECT * FROM founder_constraints WHERE product_id = ? AND deleted_at IS NULL", [id]),
      db.all("SELECT * FROM artifacts WHERE product_id = ? AND deleted_at IS NULL ORDER BY created_at DESC", [id]),
    ]);
    return c.json({ product, stages, rounds, dossier, handoffs, constraints, artifacts });
  });

  app.put("/products/:id/dossier", async (c) => {
    const { db } = c.get("runtime");
    const productId = c.req.param("id");
    const parsed = DossierUpdateSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return badRequest(c, "Invalid dossier update.", parsed.error.flatten());
    const now = nowIso();
    await db.batch([
      {
        sql: `UPDATE dossiers SET markdown = ?, sections_json = ?, edited_by_owner = ?, version = version + 1, updated_at = ?
              WHERE product_id = ?`,
        params: [parsed.data.markdown, JSON.stringify(parsed.data.sections), parsed.data.editedByOwner ? 1 : 0, now, productId],
      },
      activityStmt({
        id: newId("act"),
        productId,
        eventType: "dossier.updated",
        summary: parsed.data.editedByOwner ? "Dossier edited inline by Founder" : "Dossier updated by agent",
        createdAt: now,
      }),
    ]);
    return c.json({ ok: true, productId, updatedAt: now });
  });

  return app;
}
