import type { ComputerProviderKind } from "@nirmaan/shared";

export interface ExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface LiveViewHandle {
  kind: "electron_webcontents" | "novnc_stream";
  url?: string;
  partition?: string;
  viewOnly: boolean;
}

export interface ComputerSession {
  readonly id: string;
  readonly provider: ComputerProviderKind;
  readonly workDir: string;
  exec(command: string, args: string[], opts?: { timeoutMs?: number }): Promise<ExecResult>;
  getLiveView(): LiveViewHandle;
  destroy(): Promise<void>;
}

export interface ComputerCreateSpec {
  agentId: string;
  taskId: string;
  productStageDir: string;
  skillsReadOnlyDir: string;
  allowNetwork: boolean;
}

export interface ComputerProvider {
  readonly kind: ComputerProviderKind;
  isConfigured(): Promise<boolean>;
  createSession(spec: ComputerCreateSpec): Promise<ComputerSession>;
}

/**
 * Pluggable ComputerProvider registry so E2B can be swapped for Daytona,
 * Modal, Fly Machines, or self-hosted Firecracker with a single adapter file.
 */
export class ComputerProviderRegistry {
  private readonly providers = new Map<ComputerProviderKind, ComputerProvider>();

  register(provider: ComputerProvider): void {
    this.providers.set(provider.kind, provider);
  }

  get(kind: ComputerProviderKind): ComputerProvider | undefined {
    return this.providers.get(kind);
  }

  async listStatuses(): Promise<Array<{ kind: ComputerProviderKind; configured: boolean }>> {
    const out: Array<{ kind: ComputerProviderKind; configured: boolean }> = [];
    for (const [kind, p] of this.providers.entries()) {
      out.push({ kind, configured: await p.isConfigured() });
    }
    return out;
  }
}
