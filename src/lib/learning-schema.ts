import { z } from "zod";
import { dimensions } from "@/lib/competency/schema";

const text = (max: number) => z.string().trim().min(1).max(max);

export const learningUnitSchema = z.object({
  subjectId: text(191),
  title: text(160),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export const learningTopicSchema = z.object({
  unitId: text(191),
  parentId: z.string().trim().max(191).optional().or(z.literal("")),
  title: text(160),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  competencyDimension: z.enum(dimensions).optional().or(z.literal("")),
});

export const learningResourceSchema = z.object({
  topicId: text(191),
  title: text(200),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  url: z.string().trim().url().max(2048).refine((value) => value.startsWith("https://"), "Use an HTTPS link."),
  kind: z.enum(["article", "video", "notes", "external_problem"]),
  difficulty: z.enum(["easy", "medium", "hard"]).optional().or(z.literal("")),
});

export const learningRecordIdSchema = text(191);
export const progressStatusSchema = z.enum(["in_progress", "completed"]);
