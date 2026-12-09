import { z } from "zod";

export const CadParameterSpecSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  unit: z.string().default("mm"),
  value: z.number(),
  lockedByFounder: z.boolean().default(false),
});
export type CadParameterSpec = z.infer<typeof CadParameterSpecSchema>;

export const CadPinSchema = z.object({
  id: z.string().min(1),
  position: z.tuple([z.number(), z.number(), z.number()]),
  severity: z.enum(["info", "warn", "fail", "founder_note"]),
  author: z.string().min(1),
  message: z.string().min(1),
  resolved: z.boolean().default(false),
});
export type CadPin = z.infer<typeof CadPinSchema>;

export const CadBuildResultSchema = z.object({
  revisionId: z.string().min(1),
  engine: z.enum(["build123d", "trimesh_fallback", "kicad_step"]),
  parameters: z.array(CadParameterSpecSchema),
  stlBase64: z.string().optional(),
  stepPath: z.string().optional(),
  orthoSvgFront: z.string().optional(),
  orthoSvgTop: z.string().optional(),
  orthoSvgSide: z.string().optional(),
  metrics: z.object({
    boundingBoxMm: z.tuple([z.number(), z.number(), z.number()]),
    volumeCm3: z.number(),
    surfaceAreaCm2: z.number(),
    estimatedMassG: z.number(),
    minWallMm: z.number().nullable(),
    compileMs: z.number(),
  }),
  pins: z.array(CadPinSchema).default([]),
});
export type CadBuildResult = z.infer<typeof CadBuildResultSchema>;

export const ImagingLayerKindSchema = z.enum([
  "base_image",
  "cad_render",
  "background",
  "text",
  "badge",
  "callout_arrow",
  "compliance_block",
  "shape",
]);
export type ImagingLayerKind = z.infer<typeof ImagingLayerKindSchema>;

export const ImagingLayerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: ImagingLayerKindSchema,
  x: z.number().default(0),
  y: z.number().default(0),
  width: z.number().positive().default(400),
  height: z.number().positive().default(400),
  rotation: z.number().default(0),
  opacity: z.number().min(0).max(1).default(1),
  visible: z.boolean().default(true),
  lockedByFounder: z.boolean().default(false),
  props: z.record(z.string(), z.unknown()).default({}),
});
export type ImagingLayer = z.infer<typeof ImagingLayerSchema>;

export const MarketplacePresetSchema = z.enum([
  "amazon_in_main_2000",
  "amazon_in_aplus_banner",
  "flipkart_card",
  "meesho_square",
  "instagram_4x5",
  "reel_9x16",
]);
export type MarketplacePreset = z.infer<typeof MarketplacePresetSchema>;

export const ImagingSceneGraphSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  preset: MarketplacePresetSchema.default("amazon_in_main_2000"),
  width: z.number().int().positive().default(2000),
  height: z.number().int().positive().default(2000),
  backgroundColor: z.string().default("#FFFFFF"),
  layers: z.array(ImagingLayerSchema).default([]),
  version: z.number().int().min(1).default(1),
});
export type ImagingSceneGraph = z.infer<typeof ImagingSceneGraphSchema>;
