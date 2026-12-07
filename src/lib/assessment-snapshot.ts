import { z } from "zod";

export const assessmentItemSnapshotSchema = z.object({
  questionId: z.string().min(1),
  version: z.number().int().positive(),
  prompt: z.string(),
  options: z.array(z.string()).length(4),
  correctOption: z.number().int().min(0).max(3),
  explanation: z.string().nullable(),
  aptitudeTopicId: z.string().nullable(),
  aptitudeTopicName: z.string().nullable(),
  aptitudeCategoryName: z.string().nullable(),
  learningTopicName: z.string().nullable(),
  learningSubjectName: z.string().nullable(),
  difficulty: z.string(),
});

export type AssessmentItemSnapshot = z.infer<typeof assessmentItemSnapshotSchema>;
