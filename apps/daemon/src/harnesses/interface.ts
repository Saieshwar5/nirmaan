import type { HarnessKind, HarnessPriorityEntry } from "@nirmaan/shared";

export type HarnessEvent =
  | { type: "milestone"; label: string; progressPct?: number }
  | { type: "tool_call"; tool: string; args: Record<string, unknown> }
  | { type: "tool_result"; tool: string; ok: boolean; preview: string }
  | { type: "message"; text: string }
  | { type: "artifact"; path: string; kind: string }
  | { type: "usage"; tokensIn: number; tokensOut: number; costInr: number }
  | { type: "rate_limited"; reason: string; retryAfterSec?: number }
  | { type: "done"; summary: string }
  | { type: "error"; message: string };

export interface HarnessRunSpec {
  taskId: string;
  agentId: string;
  workDir: string;
  systemPrompt: string;
  userPrompt: string;
  mcpConfigPath: string;
  model: string;
  provider?: string;
  checkpointSummary?: string;
  disableNativeTools: boolean;
}

export interface HarnessAdapter {
  readonly kind: HarnessKind;
  isAvailable(): Promise<boolean>;
  run(spec: HarnessRunSpec, onEvent: (e: HarnessEvent) => void, signal: AbortSignal): Promise<{
    outcome: "done" | "rate_limited" | "error";
    summary: string;
    costInr: number;
  }>;
}

export interface FallbackRunResult {
  outcome: "done" | "exhausted" | "error";
  harnessUsed: HarnessKind | null;
  fallbackHistory: Array<{ harness: HarnessKind; reason: string }>;
  summary: string;
  totalCostInr: number;
}

/**
 * Runs a task across an agent's ordered Harness Priority Chain
 * (e.g. claude_code -> codex -> gemini_cli -> agy -> opencode_api).
 * When a subscription hits a usage cap mid-run, it checkpoints progress and
 * automatically continues on the next available harness.
 */
export async function runWithHarnessFallback(opts: {
  chain: readonly HarnessPriorityEntry[];
  adapters: ReadonlyMap<HarnessKind, HarnessAdapter>;
  baseSpec: Omit<HarnessRunSpec, "model" | "provider">;
  onEvent: (harness: HarnessKind, e: HarnessEvent) => void;
  onCheckpoint?: (harness: HarnessKind, summary: string) => void;
  signal: AbortSignal;
}): Promise<FallbackRunResult> {
  const fallbackHistory: Array<{ harness: HarnessKind; reason: string }> = [];
  let checkpointSummary = opts.baseSpec.checkpointSummary;
  let totalCostInr = 0;

  for (const entry of opts.chain) {
    if (!entry.enabled) continue;
    if (opts.signal.aborted) {
      return { outcome: "error", harnessUsed: null, fallbackHistory, summary: "Aborted", totalCostInr };
    }

    const adapter = opts.adapters.get(entry.harness);
    if (!adapter) {
      fallbackHistory.push({ harness: entry.harness, reason: "Adapter not registered" });
      continue;
    }

    const available = await adapter.isAvailable();
    if (!available) {
      fallbackHistory.push({ harness: entry.harness, reason: "CLI binary or API key unavailable" });
      continue;
    }

    let lastMilestone = checkpointSummary ?? "";
    const result = await adapter.run(
      {
        ...opts.baseSpec,
        model: entry.model,
        provider: entry.provider,
        checkpointSummary,
      },
      (event) => {
        if (event.type === "milestone") lastMilestone = event.label;
        opts.onEvent(entry.harness, event);
      },
      opts.signal,
    );
    totalCostInr += result.costInr;

    if (result.outcome === "done") {
      return {
        outcome: "done",
        harnessUsed: entry.harness,
        fallbackHistory,
        summary: result.summary,
        totalCostInr,
      };
    }

    if (result.outcome === "rate_limited") {
      checkpointSummary = `Continued after ${entry.harness} hit limit (${result.summary}). Last progress: ${lastMilestone}`;
      opts.onCheckpoint?.(entry.harness, checkpointSummary);
      fallbackHistory.push({ harness: entry.harness, reason: `Rate limited: ${result.summary}` });
      continue;
    }

    fallbackHistory.push({ harness: entry.harness, reason: `Error: ${result.summary}` });
  }

  return {
    outcome: "exhausted",
    harnessUsed: null,
    fallbackHistory,
    summary: "All configured harnesses were unavailable or rate-limited.",
    totalCostInr,
  };
}
