import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a 6-digit hex code like #D97757")
  .transform((val) => val.toUpperCase());

export const createArtworkSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Please give your canvas a title")
    .max(80, "Title must be 80 characters or fewer"),
  width: z.coerce.number().int().min(8).max(1024).default(64),
  height: z.coerce.number().int().min(8).max(1024).default(64),
  pixelsPerTurn: z.coerce.number().int().min(1).max(100).default(1),
  bgColor: hexColorSchema.default("#FFFDF9"),
});

export const joinInviteSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(4, "Invite code is too short")
    .max(32, "Invite code is invalid"),
});

export const commitTurnSchema = z.object({
  pixels: z
    .array(
      z.object({
        x: z.number().int(),
        y: z.number().int(),
        color: hexColorSchema,
      })
    )
    .min(1, "Place at least 1 pixel")
    .max(100, "Too many pixels in a single turn"),
  confirmOverwrite: z.boolean().default(false),
});

export const expandBoundsSchema = z.object({
  direction: z.enum(["top", "bottom", "left", "right", "all"]),
  amount: z.coerce.number().int().min(1).max(256).default(16),
});

export const updateTurnSettingsSchema = z.object({
  pixelsPerTurn: z.coerce.number().int().min(1).max(100),
});
