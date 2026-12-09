import type { DecisionKind, RoundStatus, StageStatus } from "./wm.js";

export class TransitionError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "TransitionError";
    this.code = code;
  }
}

const VALID_ROUND_TRANSITIONS: Record<RoundStatus, readonly RoundStatus[]> = {
  draft_brief: ["confirmed", "rejected"],
  confirmed: ["running", "paused"],
  running: ["paused", "interrupted", "submitted", "rejected"],
  paused: ["running", "interrupted", "rejected"],
  interrupted: ["running", "submitted", "rejected"],
  submitted: ["approved", "more", "rejected"],
  approved: [],
  more: [],
  rejected: [],
};

export function assertValidRoundTransition(from: RoundStatus, to: RoundStatus): void {
  const allowed = VALID_ROUND_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new TransitionError(
      "INVALID_ROUND_TRANSITION",
      `Cannot transition round from '${from}' to '${to}'.`,
    );
  }
}

export interface DecisionOutcome {
  nextRoundStatus: RoundStatus;
  nextStageStatus: StageStatus;
  advanceNextStage: boolean;
  createNextRound: boolean;
  reopenTargetStage: boolean;
}

/**
 * Pure deterministic gate evaluator. Enforces that a round MUST be 'submitted'
 * before a gate decision is recorded, and computes exact stage/round outcomes.
 */
export function evaluateGateDecision(
  currentRoundStatus: RoundStatus,
  decision: DecisionKind,
  targetStageId?: string | null,
): DecisionOutcome {
  if (currentRoundStatus !== "submitted") {
    throw new TransitionError(
      "ROUND_NOT_SUBMITTED",
      `Cannot record '${decision}' decision when round status is '${currentRoundStatus}' (must be 'submitted').`,
    );
  }

  switch (decision) {
    case "approve":
      return {
        nextRoundStatus: "approved",
        nextStageStatus: "approved",
        advanceNextStage: true,
        createNextRound: false,
        reopenTargetStage: false,
      };
    case "more":
      return {
        nextRoundStatus: "more",
        nextStageStatus: "working",
        advanceNextStage: false,
        createNextRound: true,
        reopenTargetStage: false,
      };
    case "reject":
      return {
        nextRoundStatus: "rejected",
        nextStageStatus: "briefing",
        advanceNextStage: false,
        createNextRound: false,
        reopenTargetStage: false,
      };
    case "send_back":
      if (!targetStageId) {
        throw new TransitionError(
          "MISSING_TARGET_STAGE",
          "A 'send_back' decision requires a targetStageId.",
        );
      }
      return {
        nextRoundStatus: "rejected",
        nextStageStatus: "stale",
        advanceNextStage: false,
        createNextRound: false,
        reopenTargetStage: true,
      };
  }
}

export interface StageOrderItem {
  id: string;
  order: number;
  status: StageStatus;
}

/**
 * Computes which downstream stages must be marked 'stale' when an earlier stage
 * is reopened or modified after approval.
 */
export function computeDownstreamStaleStages(
  stages: readonly StageOrderItem[],
  reopenedStageId: string,
): string[] {
  const target = stages.find((s) => s.id === reopenedStageId);
  if (!target) {
    throw new TransitionError("STAGE_NOT_FOUND", `Stage '${reopenedStageId}' not found.`);
  }
  return stages
    .filter(
      (s) =>
        s.order > target.order &&
        s.status !== "not_started" &&
        s.status !== "skipped",
    )
    .map((s) => s.id);
}
