import { z } from "zod";

export const resumeUploadSchema = z.object({
  resumeId: z.string().trim().max(191).optional().default(""),
  label: z.string().trim().min(2).max(120),
  targetRole: z.string().trim().max(160).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

export const resumeMetadataSchema = z.object({
  resumeId: z.string().trim().min(1).max(191),
  label: z.string().trim().min(2).max(120),
  targetRole: z.string().trim().max(160).optional().default(""),
});

export const resumeVersionIdSchema = z.string().trim().min(1).max(191);
