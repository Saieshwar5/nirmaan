import crypto from "node:crypto";
import type { AgentDefinition, AgentId, FounderConstraint, HarnessKind } from "@nirmaan/shared";
import { runWithHarnessFallback, type HarnessAdapter, type HarnessEvent } from "../harnesses/interface.js";
import type { LocalDaemonDb } from "../storage/local-db.js";

export interface ActiveAsyncTask {
  id: string;
  agentId: AgentId;
  productId: string | null;
  title: string;
  status: "running" | "waiting_on_owner" | "stalled" | "done" | "error" | "paused";
  progressPct: number;
  latestMilestone: string;
  harnessUsed: HarnessKind | null;
  startedAt: string;
  lastProgressAt: number;
  events: Array<{ ts: string; harness: HarnessKind; event: HarnessEvent }>;
  abortController: AbortController;
}

export function formatFounderConstraintsBlock(constraints: readonly FounderConstraint[]): string {
  const locked = constraints.filter((c) => c.locked);
  if (locked.length === 0) return "";
  const lines = [
    "## LOCKED FOUNDER CONSTRAINTS (MUST PRESERVE — DO NOT OVERWRITE)",
    ...locked.map(
      (c) =>
        `- [${c.scope}] ${c.targetKey} = ${JSON.stringify(c.lockedValue)}${c.note ? ` (${c.note})` : ""}`,
    ),
  ];
  return lines.join("\n");
}

/**
 * Human-Like Async Agent Scheduler:
 * - Every agent stays open for concurrent requests (Front-Desk + 0..N background tasks).
 * - Supports all 12 agents running in parallel without blocking each other.
 * - Injects locked Founder Constraints into every continuation run.
 * - Tracks progress velocity for the Stall / No-Progress Watchdog.
 */
export class HumanLikeAsyncEngine {
  private readonly tasks = new Map<string, ActiveAsyncTask>();
  private readonly db: LocalDaemonDb;
  private readonly adapters: ReadonlyMap<HarnessKind, HarnessAdapter>;

  constructor(db: LocalDaemonDb, adapters: ReadonlyMap<HarnessKind, HarnessAdapter>) {
    this.db = db;
    this.adapters = adapters;
  }

  listTasks(agentId?: AgentId): Array<Omit<ActiveAsyncTask, "abortController">> {
    const out: Array<Omit<ActiveAsyncTask, "abortController">> = [];
    for (const t of this.tasks.values()) {
      if (agentId && t.agentId !== agentId) continue;
      const { abortController: _ignored, ...view } = t;
      out.push(view);
    }
    return out;
  }

  spawnBackgroundTask(opts: {
    agent: AgentDefinition;
    productId: string | null;
    title: string;
    instruction: string;
    workDir: string;
    mcpConfigPath: string;
    systemPrompt: string;
    founderConstraints?: readonly FounderConstraint[];
    onUpdate?: (task: ActiveAsyncTask) => void;
  }): ActiveAsyncTask {
    const id = `tsk_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
    const abortController = new AbortController();
    const task: ActiveAsyncTask = {
      id,
      agentId: opts.agent.id,
      productId: opts.productId,
      title: opts.title,
      status: "running",
      progressPct: 0,
      latestMilestone: "Queued",
      harnessUsed: null,
      startedAt: new Date().toISOString(),
      lastProgressAt: Date.now(),
      events: [],
      abortController,
    };
    this.tasks.set(id, task);

    const constraintsBlock = formatFounderConstraintsBlock(opts.founderConstraints ?? []);
    const fullSystem = [opts.systemPrompt, constraintsBlock].filter(Boolean).join("\n\n");
    const existingCheckpoint = this.db.getCheckpoint(id);

    void runWithHarnessFallback({
      chain: opts.agent.harnessChain,
      adapters: this.adapters,
      baseSpec: {
        taskId: id,
        agentId: opts.agent.id,
        workDir: opts.workDir,
        systemPrompt: fullSystem,
        userPrompt: opts.instruction,
        mcpConfigPath: opts.mcpConfigPath,
        checkpointSummary: existingCheckpoint?.summary,
        disableNativeTools: true,
      },
      onEvent: (harness, event) => {
        task.harnessUsed = harness;
        task.lastProgressAt = Date.now();
        task.events.push({ ts: new Date().toISOString(), harness, event });
        if (task.events.length > 200) task.events.shift();
        if (event.type === "milestone") {
          task.latestMilestone = event.label;
          if (event.progressPct !== undefined) task.progressPct = event.progressPct;
        }
        opts.onUpdate?.(task);
      },
      onCheckpoint: (harness, summary) => {
        this.db.saveCheckpoint(id, harness, task.events.length, summary, []);
      },
      signal: abortController.signal,
    }).then((res) => {
      task.status = res.outcome === "done" ? "done" : "error";
      task.progressPct = res.outcome === "done" ? 100 : task.progressPct;
      task.latestMilestone = res.summary.slice(0, 200);
      task.harnessUsed = res.harnessUsed;
      opts.onUpdate?.(task);
    });

    return task;
  }

  detectStalledTasks(timeoutMinutes: number): ActiveAsyncTask[] {
    const cutoff = Date.now() - timeoutMinutes * 60_000;
    const stalled: ActiveAsyncTask[] = [];
    for (const t of this.tasks.values()) {
      if (t.status === "running" && t.lastProgressAt < cutoff) {
        t.status = "stalled";
        stalled.push(t);
      }
    }
    return stalled;
  }

  stopTask(taskId: string): boolean {
    const t = this.tasks.get(taskId);
    if (!t) return false;
    t.abortController.abort();
    t.status = "paused";
    return true;
  }
}
