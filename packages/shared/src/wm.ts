import { z } from "zod";
import { ActorRefSchema, DelegationPolicySchema } from "./actor.js";
import { AgentIdSchema, ComputerProviderKindSchema, HarnessKindSchema } from "./agents.js";
import { StageKeySchema } from "./autonomy.js";

export const ProductStatusSchema = z.enum(["pitch", "active", "on_hold", "launched", "archived"]);
export type ProductStatus = z.infer<typeof ProductStatusSchema>;

export const StageStatusSchema = z.enum([
  "not_started",
  "briefing",
  "working",
  "waiting_on_owner",
  "in_review",
  "approved",
  "reopened",
  "stale",
  "skipped",
]);
export type StageStatus = z.infer<typeof StageStatusSchema>;

export const RoundStatusSchema = z.enum([
  "draft_brief",
  "confirmed",
  "running",
  "paused",
  "interrupted",
  "submitted",
  "approved",
  "more",
  "rejected",
]);
export type RoundStatus = z.infer<typeof RoundStatusSchema>;

export const DecisionKindSchema = z.enum(["approve", "more", "reject", "send_back"]);
export type DecisionKind = z.infer<typeof DecisionKindSchema>;

export const ProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  idea: z.string().min(1),
  targetCustomer: z.string().default(""),
  targetPrice: z.number().min(0).default(0),
  currency: z.string().default("INR"),
  hasElectronics: z.boolean().default(false),
  status: ProductStatusSchema.default("active"),
  parentProductId: z.string().nullable().default(null),
  currentStageId: z.string().nullable().default(null),
  createdBy: ActorRefSchema,
  version: z.number().int().min(1).default(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Product = z.infer<typeof ProductSchema>;

export const CreateProductInputSchema = z.object({
  name: z.string().min(2).max(120),
  idea: z.string().min(3).max(2000),
  targetCustomer: z.string().max(400).default(""),
  targetPrice: z.number().min(0).default(0),
  currency: z.string().min(3).max(6).default("INR"),
  hasElectronics: z.boolean().default(false),
  researchQuestion: z.string().max(2000).default(""),
  status: z.enum(["pitch", "active"]).default("active"),
  parentProductId: z.string().nullable().optional(),
});
export type CreateProductInput = z.infer<typeof CreateProductInputSchema>;

export const StageSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  key: StageKeySchema,
  label: z.string().min(1),
  order: z.number().int().min(1),
  ownerAgentId: AgentIdSchema,
  status: StageStatusSchema,
  staleReason: z.string().nullable().default(null),
  version: z.number().int().min(1).default(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Stage = z.infer<typeof StageSchema>;

export const RoundBriefSchema = z.object({
  goal: z.string().min(1),
  scope: z.string().default(""),
  sources: z.array(z.string()).default([]),
  acceptanceCriteria: z.array(z.string()).default([]),
  budgetMinutes: z.number().int().min(1).default(45),
  budgetInr: z.number().min(0).default(250),
});
export type RoundBrief = z.infer<typeof RoundBriefSchema>;

export const RoundSchema = z.object({
  id: z.string().min(1),
  stageId: z.string().min(1),
  number: z.number().int().min(1),
  status: RoundStatusSchema,
  brief: RoundBriefSchema,
  summary: z.string().default(""),
  costInr: z.number().min(0).default(0),
  durationSec: z.number().int().min(0).default(0),
  version: z.number().int().min(1).default(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Round = z.infer<typeof RoundSchema>;

export const AsyncTaskStatusSchema = z.enum([
  "queued",
  "running",
  "waiting_on_owner",
  "stalled",
  "paused",
  "interrupted",
  "done",
  "failed",
  "cancelled",
]);
export type AsyncTaskStatus = z.infer<typeof AsyncTaskStatusSchema>;

export const AsyncTaskSchema = z.object({
  id: z.string().min(1),
  productId: z.string().nullable().default(null),
  stageId: z.string().nullable().default(null),
  roundId: z.string().nullable().default(null),
  agentId: AgentIdSchema,
  title: z.string().min(1),
  instruction: z.string().default(""),
  status: AsyncTaskStatusSchema.default("queued"),
  harnessUsed: HarnessKindSchema.nullable().default(null),
  computerProvider: ComputerProviderKindSchema.default("e2b_desktop"),
  progressPct: z.number().int().min(0).max(100).default(0),
  latestMilestone: z.string().default(""),
  delegation: DelegationPolicySchema.optional(),
  costInr: z.number().min(0).default(0),
  createdBy: ActorRefSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AsyncTask = z.infer<typeof AsyncTaskSchema>;

export const ActionKindSchema = z.enum([
  "email",
  "whatsapp",
  "publish",
  "ad_spend",
  "budget_release",
  "paid_data",
  "prototype_order",
  "laptop_tool_install",
  "support_refund",
  "compute_topup",
  "physical_task",
]);
export type ActionKind = z.infer<typeof ActionKindSchema>;

export const ActionStatusSchema = z.enum([
  "pending",
  "approved",
  "edited",
  "rejected",
  "executed",
  "failed",
  "expired",
]);
export type ActionStatus = z.infer<typeof ActionStatusSchema>;

export const ActionItemSchema = z.object({
  id: z.string().min(1),
  productId: z.string().nullable().default(null),
  stageId: z.string().nullable().default(null),
  agentId: AgentIdSchema,
  kind: ActionKindSchema,
  title: z.string().min(1),
  rationale: z.string().default(""),
  impactSummary: z.string().default(""),
  payload: z.record(z.string(), z.unknown()),
  status: ActionStatusSchema.default("pending"),
  idempotencyKey: z.string().min(1),
  expiresAt: z.string(),
  decidedAt: z.string().nullable().default(null),
  createdAt: z.string(),
});
export type ActionItem = z.infer<typeof ActionItemSchema>;

export const NotificationTierSchema = z.enum(["p0_urgent", "p1_digest", "p2_silent"]);
export type NotificationTier = z.infer<typeof NotificationTierSchema>;

export const StudioVendorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().default("general"),
  city: z.string().default(""),
  email: z.string().default(""),
  whatsapp: z.string().default(""),
  moq: z.number().int().min(0).default(0),
  leadTimeDays: z.number().int().min(0).default(0),
  rating: z.number().min(0).max(5).default(0),
  contactedAt: z.string().nullable().default(null),
  lastFollowUpAt: z.string().nullable().default(null),
  notes: z.string().default(""),
  updatedAt: z.string(),
});
export type StudioVendor = z.infer<typeof StudioVendorSchema>;

export const StudioMaterialSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().default("material"),
  unit: z.string().default("kg"),
  unitCostInr: z.number().min(0),
  hsnCode: z.string().default(""),
  gstPct: z.number().min(0).max(28).default(18),
  sourceNote: z.string().default(""),
  updatedAt: z.string(),
});
export type StudioMaterial = z.infer<typeof StudioMaterialSchema>;

export const ScheduleTriggerSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  label: z.string().min(1),
  agentId: AgentIdSchema,
  cronExpr: z.string().min(1),
  enabled: z.boolean().default(true),
  lastRunAt: z.string().nullable().default(null),
  nextRunAt: z.string().nullable().default(null),
});
export type ScheduleTrigger = z.infer<typeof ScheduleTriggerSchema>;
