import { z } from "zod";

export const AutonomyPresetSchema = z.enum([
  "cautious_70",
  "balanced_90",
  "high_auto_95",
]);
export type AutonomyPreset = z.infer<typeof AutonomyPresetSchema>;

export const CheckpointPolicySchema = z.enum([
  "wait_for_founder",
  "auto_within_charter",
  "hard_locked_human",
]);
export type CheckpointPolicy = z.infer<typeof CheckpointPolicySchema>;

export const StageKeySchema = z.enum([
  "research",
  "design",
  "procurement",
  "finance",
  "marketing",
  "launch",
]);
export type StageKey = z.infer<typeof StageKeySchema>;

export const GateOverrideMapSchema = z
  .record(StageKeySchema, z.enum(["wait_for_founder", "auto_within_charter"]))
  .default({});
export type GateOverrideMap = z.infer<typeof GateOverrideMapSchema>;

export const CompanyCharterSchema = z.object({
  id: z.string().min(1),
  autonomyPreset: AutonomyPresetSchema.default("balanced_90"),
  globalPaused: z.boolean().default(false),
  gateOverrides: GateOverrideMapSchema,
  minNetMarginPct: z.number().min(0).max(95).default(30),
  maxCapitalPerProductInr: z.number().min(0).default(200000),
  minRoasFloor: z.number().min(0).default(2.5),
  maxPriceDriftPct: z.number().min(0).max(50).default(10),
  dailyComputeCapInr: z.number().min(0).default(1500),
  monthlyComputeCapInr: z.number().min(0).default(25000),
  dailyAdSpendCapInr: z.number().min(0).default(2000),
  maxVendorFollowUpsPerDay: z.number().int().min(0).max(20).default(1),
  stallTimeoutMinutes: z.number().int().min(5).max(240).default(25),
  maxEngineeringFixCycles: z.number().int().min(1).max(10).default(5),
  forbiddenCategories: z.array(z.string()).default([]),
  focusCategories: z.array(z.string()).default([]),
  brandVoice: z.string().default("Clear, honest, practical Indian consumer product brand."),
  currency: z.string().default("INR"),
  version: z.number().int().min(1).default(1),
  updatedAt: z.string(),
});
export type CompanyCharter = z.infer<typeof CompanyCharterSchema>;

export const CheckpointKindSchema = z.enum([
  "product_pitch_greenlight",
  "stage_gate",
  "round_brief_after_handoff",
  "round_brief_manual_or_redirect",
  "internal_engineering_loop",
  "cross_department_request",
  "vendor_rfq_and_followup",
  "post_launch_ab_ads_price",
  "support_faq_tracking",
  "support_complaint_or_refund",
  "compute_cap_topup",
  "laptop_tool_install",
  "e2b_tool_install",
  "real_money_po_or_payment",
  "legal_tax_bis_filing",
  "captcha_or_login_wall",
  "stall_rescue",
]);
export type CheckpointKind = z.infer<typeof CheckpointKindSchema>;

export interface PolicyResolution {
  checkpoint: CheckpointKind;
  policy: CheckpointPolicy;
  reason: string;
  maxCycles?: number;
}

/**
 * Pure deterministic policy resolver for Nirmaan's 3-Preset Autonomy Slider
 * (Cautious 70% / Balanced 90% [default] / High-Auto 95%) plus hard locks.
 */
export function resolveCheckpointPolicy(
  charter: Pick<
    CompanyCharter,
    "autonomyPreset" | "globalPaused" | "gateOverrides" | "maxEngineeringFixCycles"
  >,
  checkpoint: CheckpointKind,
  opts?: { stageKey?: StageKey },
): PolicyResolution {
  if (charter.globalPaused) {
    return {
      checkpoint,
      policy: "wait_for_founder",
      reason: "Global Pause is active; all autonomous execution is halted.",
    };
  }

  // Hard locks that NEVER become automatic under any preset.
  switch (checkpoint) {
    case "real_money_po_or_payment":
      return {
        checkpoint,
        policy: "hard_locked_human",
        reason: "Hard lock: real money, POs, and payments always require the founder.",
      };
    case "legal_tax_bis_filing":
      return {
        checkpoint,
        policy: "hard_locked_human",
        reason: "Hard lock: legal, tax, BIS/FSSAI filings and contracts always require the founder.",
      };
    case "captcha_or_login_wall":
      return {
        checkpoint,
        policy: "hard_locked_human",
        reason: "Hard lock: zero bot-detection evasion; founder takes over and hands back.",
      };
    case "stall_rescue":
      return {
        checkpoint,
        policy: "hard_locked_human",
        reason: "Stall detected: paused for founder Jump-In rescue.",
      };
    case "cross_department_request":
      return {
        checkpoint,
        policy: "wait_for_founder",
        reason: "Cross-department inter-agent requests require 1-tap founder Decision Card approval.",
      };
    case "compute_cap_topup":
      return {
        checkpoint,
        policy: "wait_for_founder",
        reason: "Daily or monthly compute ceiling reached; waiting for founder top-up.",
      };
    case "laptop_tool_install":
      return {
        checkpoint,
        policy: "wait_for_founder",
        reason: "Installing headless software on the founder laptop always waits for approval.",
      };
    case "e2b_tool_install":
      return {
        checkpoint,
        policy: "auto_within_charter",
        reason: "Disposable E2B microVMs allow isolated headless tool installs automatically.",
      };
    case "round_brief_manual_or_redirect":
      return {
        checkpoint,
        policy: "wait_for_founder",
        reason: "Manual or redirected rounds wait for brief confirmation.",
      };
    case "support_complaint_or_refund":
      return {
        checkpoint,
        policy: "wait_for_founder",
        reason: "Customer complaints, defects, bad reviews, and refunds always wait for founder approval.",
      };
    default:
      break;
  }

  const preset = charter.autonomyPreset;

  if (checkpoint === "stage_gate") {
    const stageKey = opts?.stageKey;
    if (stageKey && charter.gateOverrides[stageKey]) {
      const override = charter.gateOverrides[stageKey];
      return {
        checkpoint,
        policy: override,
        reason: `Explicit per-gate override on ${stageKey}: ${override}.`,
      };
    }
    if (
      preset === "high_auto_95" &&
      (stageKey === "research" || stageKey === "procurement")
    ) {
      return {
        checkpoint,
        policy: "auto_within_charter",
        reason: `High-Auto 95% auto-advances ${stageKey} gate when Charter rules pass.`,
      };
    }
    return {
      checkpoint,
      policy: "wait_for_founder",
      reason: `${preset} keeps stage gate${stageKey ? ` (${stageKey})` : ""} on Wait for Me.`,
    };
  }

  if (checkpoint === "product_pitch_greenlight") {
    return preset === "high_auto_95"
      ? {
          checkpoint,
          policy: "auto_within_charter",
          reason: "High-Auto 95% auto-starts deep Research on pitches above Charter threshold.",
        }
      : {
          checkpoint,
          policy: "wait_for_founder",
          reason: `${preset}: Mira pitches wait for 1-tap founder Greenlight.`,
        };
  }

  if (checkpoint === "round_brief_after_handoff") {
    return preset === "cautious_70"
      ? {
          checkpoint,
          policy: "wait_for_founder",
          reason: "Cautious 70% confirms every brief before starting.",
        }
      : {
          checkpoint,
          policy: "auto_within_charter",
          reason: `${preset} auto-starts the next stage immediately from the approved Handoff.`,
        };
  }

  if (checkpoint === "internal_engineering_loop") {
    return {
      checkpoint,
      policy: "auto_within_charter",
      maxCycles: preset === "cautious_70" ? Math.min(3, charter.maxEngineeringFixCycles) : charter.maxEngineeringFixCycles,
      reason: "Engineering agents auto-iterate with read-only Neel before presenting Design.",
    };
  }

  if (checkpoint === "vendor_rfq_and_followup") {
    return preset === "cautious_70"
      ? {
          checkpoint,
          policy: "wait_for_founder",
          reason: "Cautious 70% waits on every outgoing vendor message.",
        }
      : {
          checkpoint,
          policy: "auto_within_charter",
          reason: `${preset} allows configured template RFQs & capped follow-ups automatically.`,
        };
  }

  if (checkpoint === "post_launch_ab_ads_price") {
    return preset === "cautious_70"
      ? {
          checkpoint,
          policy: "wait_for_founder",
          reason: "Cautious 70% holds live A/B, bid, and price tweaks for approval.",
        }
      : {
          checkpoint,
          policy: "auto_within_charter",
          reason: `${preset} allows guardrailed A/B, ad bid & ±% price tuning with ROAS breaker.`,
        };
  }

  // support_faq_tracking
  return preset === "cautious_70"
    ? {
        checkpoint,
        policy: "wait_for_founder",
        reason: "Cautious 70% drafts 100% of customer replies for approval.",
      }
    : {
        checkpoint,
        policy: "auto_within_charter",
        reason: `${preset} auto-answers factual FAQ and order tracking using approved templates.`,
      };
}
