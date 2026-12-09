import type { ComputerCreateSpec, ComputerProvider, ComputerSession, ExecResult } from "./interface.js";

/**
 * E2B Desktop Firecracker microVM provider.
 * Uses the E2B REST API directly so zero heavy SDK bloat is required and
 * destroys the microVM immediately after each run finishes to minimize cost.
 */
export function createE2BProvider(getApiKey: () => string | undefined): ComputerProvider {
  const apiBase = process.env.E2B_API_BASE ?? "https://api.e2b.dev";
  const templateId = process.env.E2B_DESKTOP_TEMPLATE ?? "desktop";

  return {
    kind: "e2b_desktop",
    async isConfigured() {
      return Boolean(getApiKey());
    },
    async createSession(spec: ComputerCreateSpec): Promise<ComputerSession> {
      const apiKey = getApiKey();
      if (!apiKey) {
        throw new Error("E2B_API_KEY is not configured in the Nirmaan keychain.");
      }

      const res = await fetch(`${apiBase}/sandboxes`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          templateID: templateId,
          timeout: 900,
          metadata: { agentId: spec.agentId, taskId: spec.taskId, app: "nirmaan" },
        }),
      });

      if (!res.ok) {
        throw new Error(`Failed to create E2B microVM (HTTP ${res.status}): ${await res.text()}`);
      }

      const data = (await res.json()) as { sandboxID: string; clientID?: string; envdAccessToken?: string };
      const sandboxId = data.sandboxID;
      const streamUrl = `https://6080-${sandboxId}.e2b.app/vnc.html?autoconnect=true&resize=scale`;

      return {
        id: sandboxId,
        provider: "e2b_desktop",
        workDir: "/home/user/workspace",
        async exec(command, args): Promise<ExecResult> {
          const cmd = [command, ...args].join(" ");
          const execRes = await fetch(`https://49983-${sandboxId}.e2b.app/process/start`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              ...(data.envdAccessToken ? { authorization: `Bearer ${data.envdAccessToken}` } : {}),
            },
            body: JSON.stringify({ cmd, cwd: "/home/user/workspace" }),
          });
          if (!execRes.ok) {
            return { exitCode: 1, stdout: "", stderr: `E2B exec HTTP ${execRes.status}` };
          }
          const out = (await execRes.json()) as { exitCode?: number; stdout?: string; stderr?: string };
          return {
            exitCode: out.exitCode ?? 0,
            stdout: out.stdout ?? "",
            stderr: out.stderr ?? "",
          };
        },
        getLiveView() {
          return {
            kind: "novnc_stream",
            url: streamUrl,
            viewOnly: true,
          };
        },
        async destroy() {
          // Immediately destroy microVM after run & artifact upload to minimize cost.
          await fetch(`${apiBase}/sandboxes/${sandboxId}`, {
            method: "DELETE",
            headers: { "x-api-key": apiKey },
          }).catch(() => undefined);
        },
      };
    },
  };
}
