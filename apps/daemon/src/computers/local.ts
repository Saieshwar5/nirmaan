import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { ComputerCreateSpec, ComputerProvider, ComputerSession, ExecResult } from "./interface.js";

const execFileAsync = promisify(execFile);

async function hasBubblewrap(): Promise<boolean> {
  try {
    await execFileAsync("which", ["bwrap"]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Local laptop ComputerProvider using Linux bubblewrap (bwrap) sandboxing:
 * R/W restricted strictly to the current product's stage folder & per-run dir,
 * RO to system binaries and agent skills.
 */
export function createLocalLaptopProvider(): ComputerProvider {
  return {
    kind: "local_laptop",
    async isConfigured() {
      return hasBubblewrap();
    },
    async createSession(spec: ComputerCreateSpec): Promise<ComputerSession> {
      fs.mkdirSync(spec.productStageDir, { recursive: true });
      const bwrapReady = await hasBubblewrap();
      const sessionId = `loc_${spec.taskId}`;

      return {
        id: sessionId,
        provider: "local_laptop",
        workDir: spec.productStageDir,
        async exec(command, args, opts): Promise<ExecResult> {
          const timeout = opts?.timeoutMs ?? 60_000;
          if (!bwrapReady) {
            return {
              exitCode: 127,
              stdout: "",
              stderr: "Refusing unsandboxed local execution: bubblewrap (bwrap) is not installed.",
            };
          }
          const bwrapArgs = [
            "--ro-bind",
            "/usr",
            "/usr",
            "--ro-bind",
            "/lib",
            "/lib",
            "--ro-bind",
            "/bin",
            "/bin",
            ...(fs.existsSync("/lib64") ? ["--ro-bind", "/lib64", "/lib64"] : []),
            "--proc",
            "/proc",
            "--dev",
            "/dev",
            "--tmpfs",
            "/tmp",
            "--bind",
            spec.productStageDir,
            spec.productStageDir,
            ...(fs.existsSync(spec.skillsReadOnlyDir)
              ? ["--ro-bind", spec.skillsReadOnlyDir, spec.skillsReadOnlyDir]
              : []),
            "--unshare-pid",
            "--unshare-ipc",
            "--unshare-uts",
            ...(spec.allowNetwork ? [] : ["--unshare-net"]),
            "--chdir",
            spec.productStageDir,
            "--",
            command,
            ...args,
          ];
          try {
            const { stdout, stderr } = await execFileAsync("bwrap", bwrapArgs, { timeout });
            return { exitCode: 0, stdout, stderr };
          } catch (err) {
            const e = err as { code?: number; stdout?: string; stderr?: string; message?: string };
            return {
              exitCode: typeof e.code === "number" ? e.code : 1,
              stdout: e.stdout ?? "",
              stderr: e.stderr ?? e.message ?? "bwrap execution failed",
            };
          }
        },
        getLiveView() {
          return {
            kind: "electron_webcontents",
            partition: `persist:agent-${spec.agentId}`,
            viewOnly: true,
          };
        },
        async destroy() {
          // Local stage files stay persisted for review and sync.
          void path.basename(spec.productStageDir);
        },
      };
    },
  };
}
