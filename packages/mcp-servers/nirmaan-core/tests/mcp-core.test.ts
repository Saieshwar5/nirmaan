import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  INDIA_HSN_REFERENCE,
  calculateIndiaLandedCost,
  readScopedProductFile,
  resolveScopedProductPath,
  writeScopedProductFile,
} from "../src/index.js";

describe("Nirmaan Core MCP Tools", () => {
  it("jails product file access strictly inside the active stage directory", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nirmaan-stage-"));
    try {
      expect(() => resolveScopedProductPath(tmp, "../../etc/passwd")).toThrow(/Path traversal blocked/);
      writeScopedProductFile(tmp, "reports/research.md", "# Cited Report");
      expect(readScopedProductFile(tmp, "reports/research.md")).toBe("# Cited Report");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("calculates India landed cost, net GST, margin, and break-even accurately", () => {
    expect(INDIA_HSN_REFERENCE.some((h) => h.hsn === "8516")).toBe(true);
    const out = calculateIndiaLandedCost({
      unitExFactoryInr: 720,
      toolingInr: 60000,
      firstOrderUnits: 500,
      packagingInr: 45,
      freightPerUnitInr: 55,
      gstPct: 18,
      sellingPriceInr: 2499,
      marketplaceFeePct: 16,
      returnsAllowancePct: 4,
      marketingPerUnitInr: 180,
    });
    expect(out.toolingAmortizedInr).toBe(120);
    expect(out.netMarginPct).toBeGreaterThan(25);
    expect(out.breakEvenUnits).toBeGreaterThan(0);
    expect(out.cashRequiredInr).toBe(60000 + 500 * (720 + 45 + 55));
  });

  it("handles MCP JSON-RPC initialize, tools/list, and tools/call cleanly", async () => {
    const { handleMcpRpc } = await import("../src/stdio-server.js");
    const init = await handleMcpRpc({ jsonrpc: "2.0", id: 1, method: "initialize" });
    expect((init?.result as { serverInfo: { name: string } }).serverInfo.name).toBe("nirmaan-mcp-core");

    const list = await handleMcpRpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect((list?.result as { tools: unknown[] }).tools.length).toBeGreaterThanOrEqual(5);

    const call = await handleMcpRpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "india_hsn_lookup", arguments: { query: "8516" } },
    });
    const text = (call?.result as { content: Array<{ text: string }> }).content[0]?.text ?? "";
    expect(text).toContain("Induction cooktops");
  });
});
