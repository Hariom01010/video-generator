import { z } from "zod";

const TimeStringSchema = z
  .union([z.string(), z.number()])
  .transform((val, ctx) => {
    if (typeof val === "number") return val;
    const trimmed = val.trim();
    if (trimmed.endsWith("ms")) {
      const num = parseFloat(trimmed.slice(0, -2));
      if (!isNaN(num) && num >= 0) return num / 1000;
    } else if (trimmed.endsWith("s")) {
      const num = parseFloat(trimmed.slice(0, -1));
      if (!isNaN(num) && num >= 0) return num;
    }
    ctx.addIssue({
      code: "custom",
      message: `Invalid Time Format: ${val}. Expected seconds or milliseconds`,
    });
    return z.NEVER;
  });

const HexColorSchema = z
  .string()
  .regex(
    /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/,
    "Must be a valid hex color (e.g., #0f172a)",
  );

const EasingSchema = z
  .enum(["linear", "ease-in", "ease-out", "spring"])
  .default("ease-in");

export const CameraSchema = z
  .object({
    zoom: z.coerce.number().min(0.1).max(10).default(1),
    x: z.coerce.number().default(0),
    y: z.coerce.number().default(0),
    rotation: z.coerce.number().default(0),
  })
  .prefault({});

export const TextElementSchema = z.object({
  type: z.literal("text"),
  id: z.string().optional(),
  content: z.string().min(1, `Text element requires "non-empty" content`),
  x: z.coerce.number().default(540),
  y: z.coerce.number().default(960),
  fontSize: z.coerce.number().min(8).max(500).default(64),
  color: HexColorSchema.default("#ffffff"),
  start: TimeStringSchema.default(0),
  duration: TimeStringSchema,
  easing: EasingSchema,
});

export const ImageElementSchema = z.object({
  type: z.literal("image"),
  id: z.string().optional(),
  src: z.string().min(1, "Image element requires src"),
  x: z.coerce.number().default(540),
  y: z.coerce.number().default(960),
  width: z.coerce.number().positive().optional(),
  height: z.coerce.number().positive().optional(),
  start: TimeStringSchema.default(0),
  duration: TimeStringSchema,
  easing: EasingSchema,
});

export const sceneSchema = z.object({
  id: z.string().min(1, "Each <scene> must have an id attribute"),
  duration: TimeStringSchema,
  background: HexColorSchema.default("#000000"),
  elements: z.array(
    z.discriminatedUnion("type", [TextElementSchema, ImageElementSchema]),
  ),
});

export const AudioClipSchema = z.object({
  id: z.string().optional(),
  src: z.string().min(1, "Audio clip requires src"),
  start: TimeStringSchema.default(0),
  duration: TimeStringSchema,
  volume: z.coerce.number().min(0).max(2).default(1),
});

export const RawVideoSchema = z.object({
  width: z.coerce.number().int().positive().default(1080),
  height: z.coerce.number().int().positive().default(1920),
  fps: z.coerce.number().min(1).max(120).default(30),
  camera: CameraSchema,
  scenes: z
    .array(sceneSchema)
    .min(1, "<video> must contain atleast one <scene>"),
  audio: z.array(AudioClipSchema).default([]),
});
