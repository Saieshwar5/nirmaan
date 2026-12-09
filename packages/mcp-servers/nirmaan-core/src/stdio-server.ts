import readline from "node:readline";
import {
  INDIA_HSN_REFERENCE,
  calculateIndiaLandedCost,
  readScopedProductFile,
  searchWeb,
  writeScopedProductFile,
  type LandedCostInput,
} from "./index.js";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
}

const STAGE_ROOT = process.env.NIRMAAN_STAGE_DIR ?? process.cwd();

const TOOLS = [
  {
    name: "product_file_read",
    description: "Read a file strictly inside the active product stage folder.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
    },
  },
  {
    name: "product_file_write",
    description: "Write a file strictly inside the active product stage folder.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string" }, content: { type: "string" } },
      required: ["path", "content"],
    },
  },
  {
    name: "web_search",
    description: "Search the web via Exa or Parallel.ai with source URLs.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        provider: { type: "string", enum: ["exa", "parallel"] },
        numResults: { type: "number" },
      },
      required: ["query"],
    },
  },
  {
    name: "india_landed_cost",
    description: "Calculate India landed cost, net GST, margin %, break-even units, and cash required.",
    inputSchema: { type: "object", properties: {}, additionalProperties: true },
  },
  {
    name: "india_hsn_lookup",
    description: "Look up Indian HSN code and GST slab for common physical product categories.",
    inputSchema: { type: "object", properties: { query: { type: "string" } } },
  },
];

async function handleCallTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "product_file_read":
      return { content: [{ type: "text", text: readScopedProductFile(STAGE_ROOT, String(args.path)) }] };
    case "product_file_write": {
      const full = writeScopedProductFile(STAGE_ROOT, String(args.path), String(args.content ?? ""));
      return { content: [{ type: "text", text: `Saved: ${full}` }] };
    }
    case "web_search": {
      const provider = args.provider === "parallel" ? "parallel" : "exa";
      const apiKey = provider === "parallel" ? process.env.PARALLEL_API_KEY : process.env.EXA_API_KEY;
      if (!apiKey) {
        return { isError: true, content: [{ type: "text", text: `Missing ${provider.toUpperCase()}_API_KEY` }] };
      }
      const results = await searchWeb({
        query: String(args.query),
        provider,
        apiKey,
        numResults: typeof args.numResults === "number" ? args.numResults : 10,
      });
      return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
    }
    case "india_landed_cost": {
      const out = calculateIndiaLandedCost(args as unknown as LandedCostInput);
      return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
    }
    case "india_hsn_lookup": {
      const q = String(args.query ?? "").toLowerCase();
      const matches = INDIA_HSN_REFERENCE.filter(
        (h) => !q || h.hsn.includes(q) || h.category.toLowerCase().includes(q),
      );
      return { content: [{ type: "text", text: JSON.stringify(matches, null, 2) }] };
    }
    default:
      return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }
}

export async function handleMcpRpc(req: JsonRpcRequest): Promise<Record<string, unknown> | null> {
  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: req.id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "nirmaan-mcp-core", version: "0.1.0" },
      },
    };
  }
  if (req.method === "notifications/initialized") return null;
  if (req.method === "tools/list") {
    return { jsonrpc: "2.0", id: req.id, result: { tools: TOOLS } };
  }
  if (req.method === "tools/call") {
    const name = String(req.params?.name ?? "");
    const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
    try {
      const res = await handleCallTool(name, args);
      return { jsonrpc: "2.0", id: req.id, result: res };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id: req.id,
        result: { isError: true, content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }] },
      };
    }
  }
  return {
    jsonrpc: "2.0",
    id: req.id,
    error: { code: -32601, message: `Method not found: ${req.method}` },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    void (async () => {
      try {
        const req = JSON.parse(trimmed) as JsonRpcRequest;
        const resp = await handleMcpRpc(req);
        if (resp) process.stdout.write(`${JSON.stringify(resp)}\n`);
      } catch {
        process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`);
      }
    })();
  });
}
