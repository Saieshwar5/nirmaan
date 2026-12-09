import { z } from "zod";

/**
 * Universal Actor & Delegation Protocol.
 * Every record, gate, task, and physical step carries an Actor so today's
 * 90/10 founder-on-the-loop studio graduates cleanly toward 100% autonomy
 * without rewriting core architecture.
 */
export const ActorTypeSchema = z.enum(["founder", "agent", "external_service"]);
export type ActorType = z.infer<typeof ActorTypeSchema>;

export const ActorRefSchema = z.object({
  actorType: ActorTypeSchema,
  actorId: z.string().min(1),
  displayName: z.string().min(1).optional(),
});
export type ActorRef = z.infer<typeof ActorRefSchema>;

export const DelegationModeSchema = z.enum([
  "founder_required",
  "agent_auto_within_charter",
  "agent_with_founder_fallback",
  "external_mcp_service",
]);
export type DelegationMode = z.infer<typeof DelegationModeSchema>;

export const DelegationPolicySchema = z.object({
  mode: DelegationModeSchema,
  maxAutoRetries: z.number().int().min(0).max(20).default(3),
  escalateOnBreach: z.boolean().default(true),
  fallbackActor: ActorRefSchema.optional(),
});
export type DelegationPolicy = z.infer<typeof DelegationPolicySchema>;

/**
 * Founder Constraints: when the founder steps in to edit a CAD parameter,
 * Imaging Studio layer, Dossier section, or Cost cell, the edit locks by
 * default so agents preserve it unless explicitly unlocked.
 */
export const ConstraintScopeSchema = z.enum([
  "cad_param",
  "cad_geometry",
  "pcb_layout",
  "imaging_layer",
  "dossier_section",
  "report_section",
  "cost_cell",
  "handoff_rule",
  "packaging_spec",
]);
export type ConstraintScope = z.infer<typeof ConstraintScopeSchema>;

export const FounderConstraintSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  stageId: z.string().min(1).nullable(),
  artifactId: z.string().min(1).nullable(),
  scope: ConstraintScopeSchema,
  targetKey: z.string().min(1),
  lockedValue: z.unknown(),
  note: z.string().default(""),
  locked: z.boolean().default(true),
  createdBy: ActorRefSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  version: z.number().int().min(1).default(1),
});
export type FounderConstraint = z.infer<typeof FounderConstraintSchema>;

/**
 * Stall / No-Progress Alerts: emitted by deterministic Watchdogs + Aarav
 * whenever work loops or stalls without measurable progress.
 */
export const StallReasonSchema = z.enum([
  "repeated_error",
  "repeated_dfm_fail",
  "no_milestone_timeout",
  "vendor_deadlock",
  "marketplace_rejection",
  "charter_margin_deadlock",
  "agent_requested_assist",
]);
export type StallReason = z.infer<typeof StallReasonSchema>;

export const StallStatusSchema = z.enum([
  "open",
  "founder_stepped_in",
  "resolved_handed_back",
  "redirected",
  "dismissed",
]);
export type StallStatus = z.infer<typeof StallStatusSchema>;

export const JumpInTargetSchema = z.object({
  route: z.enum(["work", "agents", "activity", "surfaces", "settings"]),
  productId: z.string().optional(),
  stageId: z.string().optional(),
  agentId: z.string().optional(),
  taskId: z.string().optional(),
  surface: z.enum(["cad_studio", "drawing", "board", "imaging_studio"]).optional(),
  artifactId: z.string().optional(),
  pinId: z.string().optional(),
});
export type JumpInTarget = z.infer<typeof JumpInTargetSchema>;

export const StallAlertSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  stageId: z.string().min(1).nullable(),
  taskId: z.string().min(1).nullable(),
  agentId: z.string().min(1),
  reason: StallReasonSchema,
  blockerSummary: z.string().min(1),
  attemptedFixes: z.array(z.string()).default([]),
  proposedOptions: z.array(z.string()).default([]),
  jumpIn: JumpInTargetSchema,
  status: StallStatusSchema.default("open"),
  createdAt: z.string(),
  updatedAt: z.string(),
  resolvedAt: z.string().nullable().default(null),
});
export type StallAlert = z.infer<typeof StallAlertSchema>;
