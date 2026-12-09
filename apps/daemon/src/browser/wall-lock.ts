import type { AgentId, BrowserControlState } from "@nirmaan/shared";
import type { WallKind } from "./challenge.js";

export interface AgentBrowserSessionState {
  agentId: AgentId;
  controlState: BrowserControlState;
  lockedOrigins: Map<string, { kind: WallKind; reason: string; lockedAt: string }>;
  currentUrl: string;
}

/**
 * 1-hit origin lock & Take Over / Hand Back state machine (ported from ocean-v1).
 * After a single CAPTCHA/login hit on an origin, all agent actions on that origin
 * are refused until the founder clicks Take Over, resolves it, and clicks Hand Back.
 */
export class BrowserWallLockManager {
  private readonly sessions = new Map<AgentId, AgentBrowserSessionState>();

  getOrCreate(agentId: AgentId): AgentBrowserSessionState {
    let s = this.sessions.get(agentId);
    if (!s) {
      s = {
        agentId,
        controlState: "idle",
        lockedOrigins: new Map(),
        currentUrl: "about:blank",
      };
      this.sessions.set(agentId, s);
    }
    return s;
  }

  assertAgentCanAct(agentId: AgentId, targetUrl: string): { allowed: boolean; reason?: string } {
    const s = this.getOrCreate(agentId);
    if (s.controlState === "founder_controlling") {
      return { allowed: false, reason: "Founder is currently controlling this browser." };
    }
    const origin = extractOrigin(targetUrl);
    const lock = origin ? s.lockedOrigins.get(origin) : undefined;
    if (lock) {
      return {
        allowed: false,
        reason: `Origin ${origin} is locked after '${lock.kind}' wall (${lock.reason}). Waiting for founder Take Over -> Hand Back.`,
      };
    }
    return { allowed: true };
  }

  recordChallengeHit(agentId: AgentId, url: string, kind: WallKind, reason: string): string | null {
    const s = this.getOrCreate(agentId);
    const origin = extractOrigin(url);
    s.controlState = "challenged_waiting";
    s.currentUrl = url;
    if (origin) {
      s.lockedOrigins.set(origin, { kind, reason, lockedAt: new Date().toISOString() });
    }
    return origin;
  }

  takeOver(agentId: AgentId): AgentBrowserSessionState {
    const s = this.getOrCreate(agentId);
    s.controlState = "founder_controlling";
    return s;
  }

  handBack(agentId: AgentId, clearOrigin?: string): AgentBrowserSessionState {
    const s = this.getOrCreate(agentId);
    if (clearOrigin) {
      s.lockedOrigins.delete(clearOrigin);
    } else {
      s.lockedOrigins.clear();
    }
    s.controlState = "agent_controlling";
    return s;
  }
}

function extractOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
