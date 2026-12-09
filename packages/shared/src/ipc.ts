import { z } from "zod";
import { AgentIdSchema } from "./agents.js";

export const BrowserControlStateSchema = z.enum([
  "idle",
  "agent_controlling",
  "founder_controlling",
  "challenged_waiting",
]);
export type BrowserControlState = z.infer<typeof BrowserControlStateSchema>;

export const IpcBrowserBoundsSchema = z.object({
  agentId: AgentIdSchema,
  x: z.number().int(),
  y: z.number().int(),
  width: z.number().int().min(0),
  height: z.number().int().min(0),
  visible: z.boolean(),
});
export type IpcBrowserBounds = z.infer<typeof IpcBrowserBoundsSchema>;

export const IpcNotifyPayloadSchema = z.object({
  title: z.string().min(1).max(160),
  body: z.string().min(1).max(500),
  tier: z.enum(["p0_urgent", "p1_digest"]),
  deepLink: z.string().optional(),
});
export type IpcNotifyPayload = z.infer<typeof IpcNotifyPayloadSchema>;

export const IpcSecretSetSchema = z.object({
  key: z.string().min(1).max(80),
  value: z.string().min(1),
});

export const IpcNativeOpenSchema = z.object({
  app: z.enum(["freecad", "kicad", "blender", "orcaslicer", "inkscape"]),
  filePath: z.string().min(1),
  productId: z.string().min(1),
  stageId: z.string().min(1),
  roundId: z.string().min(1),
});
export type IpcNativeOpen = z.infer<typeof IpcNativeOpenSchema>;

export const DaemonEndpointSchema = z.object({
  url: z.string().url(),
  token: z.string().min(16),
  pid: z.number().int().positive(),
  startedAt: z.string(),
});
export type DaemonEndpoint = z.infer<typeof DaemonEndpointSchema>;
