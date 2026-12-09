import { describe, expect, it } from "vitest";
import {
  TransitionError,
  assertValidRoundTransition,
  computeDownstreamStaleStages,
  evaluateGateDecision,
  type StageOrderItem,
} from "../src/index.js";

describe("Round & Stage State Machine", () => {
  it("allows valid round transitions and rejects invalid ones", () => {
    expect(() => assertValidRoundTransition("draft_brief", "confirmed")).not.toThrow();
    expect(() => assertValidRoundTransition("running", "submitted")).not.toThrow();
    expect(() => assertValidRoundTransition("draft_brief", "approved")).toThrow(TransitionError);
    expect(() => assertValidRoundTransition("approved", "running")).toThrow(TransitionError);
  });

  it("refuses gate decisions on unsubmitted rounds", () => {
    expect(() => evaluateGateDecision("running", "approve")).toThrow(TransitionError);
    expect(() => evaluateGateDecision("draft_brief", "reject")).toThrow(TransitionError);
  });

  it("computes exact outcomes for approve, more, reject, and send_back", () => {
    expect(evaluateGateDecision("submitted", "approve")).toEqual({
      nextRoundStatus: "approved",
      nextStageStatus: "approved",
      advanceNextStage: true,
      createNextRound: false,
      reopenTargetStage: false,
    });

    expect(evaluateGateDecision("submitted", "more")).toEqual({
      nextRoundStatus: "more",
      nextStageStatus: "working",
      advanceNextStage: false,
      createNextRound: true,
      reopenTargetStage: false,
    });

    expect(() => evaluateGateDecision("submitted", "send_back")).toThrow(TransitionError);
    expect(evaluateGateDecision("submitted", "send_back", "stg_design").reopenTargetStage).toBe(true);
  });

  it("marks only started/approved downstream stages stale when an earlier stage reopens", () => {
    const stages: StageOrderItem[] = [
      { id: "stg_research", order: 1, status: "approved" },
      { id: "stg_design", order: 2, status: "approved" },
      { id: "stg_procurement", order: 3, status: "approved" },
      { id: "stg_finance", order: 4, status: "in_review" },
      { id: "stg_marketing", order: 5, status: "not_started" },
      { id: "stg_launch", order: 6, status: "skipped" },
    ];
    expect(computeDownstreamStaleStages(stages, "stg_design")).toEqual([
      "stg_procurement",
      "stg_finance",
    ]);
  });
});
