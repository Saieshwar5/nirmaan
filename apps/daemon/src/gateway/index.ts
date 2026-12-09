import {
  resolveCheckpointPolicy,
  type AgentDefinition,
  type CheckpointKind,
  type CompanyCharter,
  type PermissionLevel,
} from "@nirmaan/shared";

export interface GatewayCheckInput {
  agent: AgentDefinition;
  charter: CompanyCharter;
  capability: string;
  checkpoint?: CheckpointKind;
  vendorAlreadyContacted?: boolean;
  vendorFollowUpsToday?: number;
  dailySpendInr?: number;
}

export interface GatewayDecision {
  verdict: PermissionLevel;
  reason: string;
}

const HARD_NEVER_CAPABILITIES = new Set([
  "money.spend",
  "po.place",
  "price.accept",
  "legal.filing.submit",
  "wm.hard_delete",
]);

/**
 * Code-enforced Tool Gateway: prompts can be ignored, the Gateway cannot.
 * Evaluates hard locks, active 3-Preset Autonomy Slider, agent permission map,
 * and per-vendor / daily spend ceilings.
 */
export function evaluateGatewayPermission(input: GatewayCheckInput): GatewayDecision {
  if (HARD_NEVER_CAPABILITIES.has(input.capability)) {
    return {
      verdict: "never",
      reason: `Hard-locked capability '${input.capability}' can never be executed automatically.`,
    };
  }

  if (input.charter.globalPaused) {
    return {
      verdict: "ask",
      reason: "Global Pause is enabled — holding external action for founder.",
    };
  }

  if (
    input.dailySpendInr !== undefined &&
    input.charter.dailyComputeCapInr > 0 &&
    input.dailySpendInr >= input.charter.dailyComputeCapInr
  ) {
    return {
      verdict: "ask",
      reason: `Daily compute cap ₹${input.charter.dailyComputeCapInr} reached; founder top-up required.`,
    };
  }

  if (input.agent.readOnly && input.capability.includes(".write")) {
    return {
      verdict: "never",
      reason: `Agent '${input.agent.name}' is strictly read-only.`,
    };
  }

  // Configured Procurement follow-up cap check.
  if (input.capability === "outreach.followup.capped") {
    if (!input.vendorAlreadyContacted) {
      return {
        verdict: "ask",
        reason: "Vendor has not been contacted before; first contact cannot use follow-up rule.",
      };
    }
    if ((input.vendorFollowUpsToday ?? 0) >= input.charter.maxVendorFollowUpsPerDay) {
      return {
        verdict: "ask",
        reason: `Daily follow-up cap (${input.charter.maxVendorFollowUpsPerDay}/vendor/day) reached.`,
      };
    }
  }

  if (input.checkpoint) {
    const resolved = resolveCheckpointPolicy(input.charter, input.checkpoint);
    if (resolved.policy === "hard_locked_human") {
      return { verdict: "never", reason: resolved.reason };
    }
    if (resolved.policy === "wait_for_founder") {
      return { verdict: "ask", reason: resolved.reason };
    }
  }

  const agentPerm = input.agent.permissions[input.capability];
  if (!agentPerm) {
    return {
      verdict: "ask",
      reason: `Capability '${input.capability}' is not explicitly allowlisted for ${input.agent.name}; defaulting to ask.`,
    };
  }

  return {
    verdict: agentPerm,
    reason: `Agent '${input.agent.name}' policy for '${input.capability}' is '${agentPerm}'.`,
  };
}
