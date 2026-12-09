import { describe, expect, it } from "vitest";
import {
  AgentDefinitionSchema,
  DEFAULT_AGENTS,
  resolveCheckpointPolicy,
  type CompanyCharter,
} from "../src/index.js";

function makeCharter(overrides: Partial<CompanyCharter> = {}): CompanyCharter {
  return {
    id: "charter_default",
    autonomyPreset: "balanced_90",
    globalPaused: false,
    gateOverrides: {},
    minNetMarginPct: 30,
    maxCapitalPerProductInr: 200000,
    minRoasFloor: 2.5,
    maxPriceDriftPct: 10,
    dailyComputeCapInr: 1500,
    monthlyComputeCapInr: 25000,
    dailyAdSpendCapInr: 2000,
    maxVendorFollowUpsPerDay: 1,
    stallTimeoutMinutes: 25,
    maxEngineeringFixCycles: 5,
    forbiddenCategories: [],
    focusCategories: [],
    brandVoice: "Honest practical Indian consumer brand",
    currency: "INR",
    version: 1,
    updatedAt: "2026-12-09T00:00:00Z",
    ...overrides,
  };
}

describe("3-Preset Autonomy Slider Policy Resolver", () => {
  it("enforces hard locks across every preset including high_auto_95", () => {
    const charter = makeCharter({ autonomyPreset: "high_auto_95" });
    expect(resolveCheckpointPolicy(charter, "real_money_po_or_payment").policy).toBe("hard_locked_human");
    expect(resolveCheckpointPolicy(charter, "legal_tax_bis_filing").policy).toBe("hard_locked_human");
    expect(resolveCheckpointPolicy(charter, "captcha_or_login_wall").policy).toBe("hard_locked_human");
    expect(resolveCheckpointPolicy(charter, "stall_rescue").policy).toBe("hard_locked_human");
    expect(resolveCheckpointPolicy(charter, "cross_department_request").policy).toBe("wait_for_founder");
  });

  it("halts everything when Global Pause is enabled", () => {
    const charter = makeCharter({ globalPaused: true, autonomyPreset: "high_auto_95" });
    expect(resolveCheckpointPolicy(charter, "e2b_tool_install").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "support_faq_tracking").policy).toBe("wait_for_founder");
  });

  it("applies Balanced 90% defaults accurately", () => {
    const charter = makeCharter({ autonomyPreset: "balanced_90" });
    expect(resolveCheckpointPolicy(charter, "product_pitch_greenlight").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "stage_gate", { stageKey: "research" }).policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "round_brief_after_handoff").policy).toBe("auto_within_charter");
    expect(resolveCheckpointPolicy(charter, "round_brief_manual_or_redirect").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "vendor_rfq_and_followup").policy).toBe("auto_within_charter");
    expect(resolveCheckpointPolicy(charter, "post_launch_ab_ads_price").policy).toBe("auto_within_charter");
    expect(resolveCheckpointPolicy(charter, "support_faq_tracking").policy).toBe("auto_within_charter");
    expect(resolveCheckpointPolicy(charter, "support_complaint_or_refund").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "laptop_tool_install").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "e2b_tool_install").policy).toBe("auto_within_charter");
  });

  it("respects explicit per-gate overrides", () => {
    const charter = makeCharter({
      autonomyPreset: "balanced_90",
      gateOverrides: { research: "auto_within_charter" },
    });
    expect(resolveCheckpointPolicy(charter, "stage_gate", { stageKey: "research" }).policy).toBe("auto_within_charter");
    expect(resolveCheckpointPolicy(charter, "stage_gate", { stageKey: "design" }).policy).toBe("wait_for_founder");
  });

  it("switches to conservative wait gates under Cautious 70%", () => {
    const charter = makeCharter({ autonomyPreset: "cautious_70" });
    expect(resolveCheckpointPolicy(charter, "vendor_rfq_and_followup").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "post_launch_ab_ads_price").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "support_faq_tracking").policy).toBe("wait_for_founder");
    expect(resolveCheckpointPolicy(charter, "internal_engineering_loop").maxCycles).toBe(3);
  });
});

describe("12-Agent 5-Division Blueprint Registry", () => {
  it("validates all 12 default agents with strict schemas and ₹0 dormant rules", () => {
    expect(DEFAULT_AGENTS).toHaveLength(12);
    for (const agent of DEFAULT_AGENTS) {
      expect(() => AgentDefinitionSchema.parse(agent)).not.toThrow();
      expect(agent.permissions["money.spend"]).toBe("never");
    }
    const kiran = DEFAULT_AGENTS.find((a) => a.id === "electronics");
    expect(kiran?.activationRule).toBe("electronics_only");
    const neel = DEFAULT_AGENTS.find((a) => a.id === "design_checker");
    expect(neel?.readOnly).toBe(true);
    expect(neel?.permissions["files.product.write"]).toBe("never");
  });
});
