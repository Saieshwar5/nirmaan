import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import type { HarnessKind } from "@nirmaan/shared";
import type { HarnessAdapter, HarnessEvent, HarnessRunSpec } from "./interface.js";

const execFileAsync = promisify(execFile);

async function commandExists(bin: string): Promise<boolean> {
  try {
    await execFileAsync("which", [bin]);
    return true;
  } catch {
    return false;
  }
}

const RATE_LIMIT_PATTERN = /(rate.?limit|quota|429|5-hour|usage limit|too many requests|overloaded)/i;

function buildPromptWithCheckpoint(spec: HarnessRunSpec): string {
  const parts = [spec.systemPrompt, "", spec.userPrompt];
  if (spec.checkpointSummary) {
    parts.push("", `## Continuation Checkpoint\n${spec.checkpointSummary}`);
  }
  return parts.join("\n");
}

function createCliAdapter(opts: {
  kind: HarnessKind;
  binary: string;
  buildArgs: (spec: HarnessRunSpec) => string[];
}): HarnessAdapter {
  return {
    kind: opts.kind,
    async isAvailable() {
      return commandExists(opts.binary);
    },
    run(spec, onEvent, signal) {
      return new Promise((resolve) => {
        const args = opts.buildArgs(spec);
        onEvent({ type: "milestone", label: `Starting ${opts.kind} (${opts.binary})`, progressPct: 5 });

        const child = spawn(opts.binary, args, {
          cwd: spec.workDir,
          stdio: ["pipe", "pipe", "pipe"],
          env: { ...process.env },
        });

        let stdoutBuf = "";
        let stderrBuf = "";
        const onAbort = () => child.kill("SIGTERM");
        signal.addEventListener("abort", onAbort, { once: true });

        child.stdout.on("data", (chunk: Buffer) => {
          const text = chunk.toString("utf8");
          stdoutBuf += text;
          for (const line of text.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const parsed = JSON.parse(trimmed) as { type?: string; text?: string; message?: string };
              if (parsed.text || parsed.message) {
                onEvent({ type: "message", text: String(parsed.text ?? parsed.message) });
              }
            } catch {
              onEvent({ type: "message", text: trimmed.slice(0, 400) });
            }
          }
        });

        child.stderr.on("data", (chunk: Buffer) => {
          stderrBuf += chunk.toString("utf8");
        });

        child.on("close", (code) => {
          signal.removeEventListener("abort", onAbort);
          const combined = `${stderrBuf}\n${stdoutBuf}`;
          if (RATE_LIMIT_PATTERN.test(combined)) {
            onEvent({ type: "rate_limited", reason: stderrBuf.trim() || "Rate limit hit" });
            resolve({ outcome: "rate_limited", summary: stderrBuf.trim() || "Rate limit hit", costInr: 0 });
            return;
          }
          if (code === 0) {
            const summary = stdoutBuf.trim().slice(-1200) || "Completed successfully.";
            onEvent({ type: "done", summary });
            resolve({ outcome: "done", summary, costInr: 0 });
          } else {
            const msg = stderrBuf.trim().slice(-500) || `Exited with code ${code}`;
            onEvent({ type: "error", message: msg });
            resolve({ outcome: "error", summary: msg, costInr: 0 });
          }
        });

        child.stdin.write(buildPromptWithCheckpoint(spec));
        child.stdin.end();
      });
    },
  };
}

/**
 * Direct OpenRouter / Fireworks API harness adapter (also used as OpenCode/Pi fallback).
 */
function createApiHarnessAdapter(getApiKey: () => string | undefined): HarnessAdapter {
  return {
    kind: "opencode_api",
    async isAvailable() {
      return Boolean(getApiKey());
    },
    async run(spec, onEvent, signal) {
      const apiKey = getApiKey();
      if (!apiKey) return { outcome: "error", summary: "Missing OpenRouter/Fireworks API key.", costInr: 0 };

      const baseUrl =
        spec.provider === "fireworks"
          ? "https://api.fireworks.ai/inference/v1/chat/completions"
          : "https://openrouter.ai/api/v1/chat/completions";

      onEvent({ type: "milestone", label: `Calling API harness (${spec.model})`, progressPct: 20 });
      try {
        const res = await fetch(baseUrl, {
          method: "POST",
          signal,
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: spec.model === "default" ? "anthropic/claude-sonnet-4" : spec.model,
            messages: [
              { role: "system", content: spec.systemPrompt },
              { role: "user", content: buildPromptWithCheckpoint({ ...spec, systemPrompt: "" }) },
            ],
          }),
        });

        if (res.status === 429) {
          onEvent({ type: "rate_limited", reason: "HTTP 429 from API provider" });
          return { outcome: "rate_limited", summary: "HTTP 429", costInr: 0 };
        }
        if (!res.ok) {
          const text = await res.text();
          return { outcome: "error", summary: `API HTTP ${res.status}: ${text.slice(0, 300)}`, costInr: 0 };
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        const content = data.choices?.[0]?.message?.content ?? "";
        const tin = data.usage?.prompt_tokens ?? 0;
        const tout = data.usage?.completion_tokens ?? 0;
        const costInr = Number((((tin * 3 + tout * 15) / 1_000_000) * 85).toFixed(2));
        onEvent({ type: "usage", tokensIn: tin, tokensOut: tout, costInr });
        onEvent({ type: "done", summary: content.slice(0, 1200) });
        return { outcome: "done", summary: content, costInr };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        onEvent({ type: "error", message: msg });
        return { outcome: "error", summary: msg, costInr: 0 };
      }
    },
  };
}

export function createDefaultHarnessAdapters(getApiKey: () => string | undefined): Map<HarnessKind, HarnessAdapter> {
  const map = new Map<HarnessKind, HarnessAdapter>();

  map.set(
    "claude_code",
    createCliAdapter({
      kind: "claude_code",
      binary: "claude",
      buildArgs: (spec) => [
        "-p",
        "--output-format",
        "stream-json",
        "--mcp-config",
        spec.mcpConfigPath,
        ...(spec.disableNativeTools ? ["--strict-mcp-config", "--disallowedTools", "Bash,Edit,Write,WebFetch"] : []),
      ],
    }),
  );

  map.set(
    "codex",
    createCliAdapter({
      kind: "codex",
      binary: "codex",
      buildArgs: (spec) => ["exec", "--json", ...(spec.model !== "default" ? ["-m", spec.model] : [])],
    }),
  );

  map.set(
    "gemini_cli",
    createCliAdapter({
      kind: "gemini_cli",
      binary: "gemini",
      buildArgs: (spec) => ["--output-format", "stream-json", ...(spec.model !== "default" ? ["-m", spec.model] : [])],
    }),
  );

  map.set(
    "agy",
    createCliAdapter({
      kind: "agy",
      binary: "agy",
      buildArgs: () => ["run", "--json"],
    }),
  );

  map.set("opencode_api", createApiHarnessAdapter(getApiKey));
  return map;
}

export async function detectInstalledHarnesses(getApiKey: () => string | undefined) {
  const adapters = createDefaultHarnessAdapters(getApiKey);
  const statuses: Array<{ harness: HarnessKind; available: boolean }> = [];
  for (const [kind, adapter] of adapters.entries()) {
    statuses.push({ harness: kind, available: await adapter.isAvailable() });
  }
  return statuses;
}
