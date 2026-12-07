import { z } from "zod";

const id = z.string().trim().min(1).max(191);

export const assessmentSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional().default(""),
  instructions: z.string().trim().max(4000).optional().default(""),
  kind: z.enum(["APTITUDE", "QUIZ", "MOCK"]),
  learningTopicId: z.union([id, z.literal("")]).optional().default(""),
  durationMinutes: z.coerce.number().int().min(1).max(600).optional().or(z.literal("")),
  questionLimit: z.coerce.number().int().min(1).max(200).optional().or(z.literal("")),
  difficultyFilter: z.enum(["any", "easy", "medium", "hard"]).optional().default("any"),
});

export const assessmentQuestionSchema = z.object({
  assessmentId: id,
  aptitudeTopicId: z.union([id, z.literal("")]).optional().default(""),
  learningTopicId: z.union([id, z.literal("")]).optional().default(""),
  prompt: z.string().trim().min(5).max(10000),
  optionA: z.string().trim().min(1).max(1000),
  optionB: z.string().trim().min(1).max(1000),
  optionC: z.string().trim().min(1).max(1000),
  optionD: z.string().trim().min(1).max(1000),
  correctOption: z.coerce.number().int().min(0).max(3),
  explanation: z.string().trim().max(4000).optional().default(""),
  difficulty: z.enum(["easy", "medium", "hard"]),
});

export const assessmentIdSchema = id;
