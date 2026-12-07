import { z } from "zod";

export const interviewQuestionSchema = z.object({
  categoryId: z.string().trim().min(1).max(191),
  prompt: z.string().trim().min(10).max(10000),
  referenceAnswer: z.string().trim().max(10000).optional().default(""),
  referenceUrl: z.union([z.literal(""), z.string().trim().url().max(2048).refine((value) => value.startsWith("https://"))]).optional().default(""),
  difficulty: z.enum(["easy", "medium", "hard"]),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export const interviewQuestionIdSchema = z.string().trim().min(1).max(191);
export const interviewPreparationStatusSchema = z.enum(["NOT_STARTED", "IN_PROGRESS", "PREPARED", "TO_REVISE"]);
