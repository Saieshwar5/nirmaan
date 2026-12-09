import fs from "node:fs";
import path from "node:path";

/**
 * Strictly path-jailed product file tool so an agent can NEVER escape
 * ~/Nirmaan/products/<slug>/<stage>/.
 */
export function resolveScopedProductPath(stageRoot: string, relPath: string): string {
  const root = path.resolve(stageRoot);
  const resolved = path.resolve(root, relPath);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error(`Path traversal blocked: "${relPath}" escapes stage directory.`);
  }
  return resolved;
}

export function writeScopedProductFile(stageRoot: string, relPath: string, content: string | Buffer): string {
  const full = resolveScopedProductPath(stageRoot, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  return full;
}

export function readScopedProductFile(stageRoot: string, relPath: string): string {
  const full = resolveScopedProductPath(stageRoot, relPath);
  return fs.readFileSync(full, "utf8");
}

/**
 * Pluggable Web Search MCP: Exa + Parallel.ai.
 */
export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  provider: "exa" | "parallel";
}

export async function searchWeb(opts: {
  query: string;
  provider: "exa" | "parallel";
  apiKey: string;
  numResults?: number;
  includeDomains?: string[];
}): Promise<SearchResultItem[]> {
  const count = opts.numResults ?? 10;
  if (opts.provider === "exa") {
    const res = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": opts.apiKey },
      body: JSON.stringify({
        query: opts.query,
        numResults: count,
        ...(opts.includeDomains?.length ? { includeDomains: opts.includeDomains } : {}),
        contents: { text: { maxCharacters: 1200 } },
      }),
    });
    if (!res.ok) throw new Error(`Exa search failed (HTTP ${res.status})`);
    const data = (await res.json()) as { results?: Array<{ title?: string; url: string; text?: string }> };
    return (data.results ?? []).map((r) => ({
      title: r.title ?? r.url,
      url: r.url,
      snippet: (r.text ?? "").slice(0, 600),
      provider: "exa",
    }));
  }

  const res = await fetch("https://api.parallel.ai/v1beta/search", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": opts.apiKey },
    body: JSON.stringify({
      objective: opts.query,
      max_results: count,
      ...(opts.includeDomains?.length ? { source_policy: { include_domains: opts.includeDomains } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Parallel search failed (HTTP ${res.status})`);
  const data = (await res.json()) as { results?: Array<{ title?: string; url: string; excerpts?: string[] }> };
  return (data.results ?? []).map((r) => ({
    title: r.title ?? r.url,
    url: r.url,
    snippet: (r.excerpts ?? []).join(" ").slice(0, 600),
    provider: "parallel",
  }));
}

/**
 * India GST / HSN lookup + deterministic Landed Cost & Channel Margin calculator (Lakshmi).
 */
export const INDIA_HSN_REFERENCE: Array<{ hsn: string; category: string; gstPct: number }> = [
  { hsn: "8516", category: "Induction cooktops, electric kettles & domestic heating appliances", gstPct: 18 },
  { hsn: "7323", category: "Stainless steel kitchenware, bottles & household articles", gstPct: 12 },
  { hsn: "3924", category: "Plastic household organizers, tableware & containers", gstPct: 18 },
  { hsn: "9405", category: "Desk lamps, LED luminaires & lighting fittings", gstPct: 12 },
  { hsn: "4819", category: "Corrugated retail packaging boxes & cartons", gstPct: 12 },
  { hsn: "8534", category: "Printed circuit boards (PCBs)", gstPct: 18 },
];

export interface LandedCostInput {
  unitExFactoryInr: number;
  toolingInr: number;
  firstOrderUnits: number;
  packagingInr: number;
  freightPerUnitInr: number;
  customsDutyInr?: number;
  gstPct: number;
  sellingPriceInr: number;
  marketplaceFeePct: number;
  returnsAllowancePct: number;
  marketingPerUnitInr: number;
}

export interface LandedCostOutput {
  toolingAmortizedInr: number;
  baseCostInr: number;
  netGstOutflowInr: number;
  marketplaceFeeInr: number;
  returnsAllowanceInr: number;
  totalLandedCostInr: number;
  netProfitPerUnitInr: number;
  netMarginPct: number;
  breakEvenUnits: number;
  cashRequiredInr: number;
}

export function calculateIndiaLandedCost(i: LandedCostInput): LandedCostOutput {
  const units = Math.max(1, i.firstOrderUnits);
  const toolingAmortizedInr = i.toolingInr / units;
  const baseCostInr =
    i.unitExFactoryInr + toolingAmortizedInr + i.packagingInr + i.freightPerUnitInr + (i.customsDutyInr ?? 0);
  const outputGst = (i.sellingPriceInr * i.gstPct) / (100 + i.gstPct);
  const inputGstCredit = (i.unitExFactoryInr + i.packagingInr) * (i.gstPct / 100);
  const netGstOutflowInr = Math.max(0, outputGst - inputGstCredit);
  const marketplaceFeeInr = (i.sellingPriceInr * i.marketplaceFeePct) / 100;
  const returnsAllowanceInr = (i.sellingPriceInr * i.returnsAllowancePct) / 100;
  const totalLandedCostInr =
    baseCostInr + netGstOutflowInr + marketplaceFeeInr + returnsAllowanceInr + i.marketingPerUnitInr;
  const netProfitPerUnitInr = i.sellingPriceInr - totalLandedCostInr;
  const netMarginPct = i.sellingPriceInr > 0 ? (netProfitPerUnitInr / i.sellingPriceInr) * 100 : 0;
  const contributionBeforeTooling = netProfitPerUnitInr + toolingAmortizedInr;
  const breakEvenUnits =
    contributionBeforeTooling > 0 ? Math.ceil(i.toolingInr / contributionBeforeTooling) : Infinity;
  const cashRequiredInr = i.toolingInr + units * (i.unitExFactoryInr + i.packagingInr + i.freightPerUnitInr);

  return {
    toolingAmortizedInr: Number(toolingAmortizedInr.toFixed(2)),
    baseCostInr: Number(baseCostInr.toFixed(2)),
    netGstOutflowInr: Number(netGstOutflowInr.toFixed(2)),
    marketplaceFeeInr: Number(marketplaceFeeInr.toFixed(2)),
    returnsAllowanceInr: Number(returnsAllowanceInr.toFixed(2)),
    totalLandedCostInr: Number(totalLandedCostInr.toFixed(2)),
    netProfitPerUnitInr: Number(netProfitPerUnitInr.toFixed(2)),
    netMarginPct: Number(netMarginPct.toFixed(2)),
    breakEvenUnits,
    cashRequiredInr: Number(cashRequiredInr.toFixed(2)),
  };
}
