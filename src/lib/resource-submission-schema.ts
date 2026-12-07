import { z } from "zod";

const recordId = z.string().trim().min(1).max(191);

export const resourceSubmissionSchema = z.object({
  topicId: recordId,
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(3000).optional().default(""),
  url: z.string().trim().url().max(2048).refine((value) => {
    try { return new URL(value).protocol === "https:"; } catch { return false; }
  }, "Use an HTTPS link."),
  kind: z.enum(["article", "video", "notes", "external_problem"]),
}).strict();

export const resourceSubmissionIdSchema = recordId;

export const resourceReviewSchema = z.object({
  submissionId: recordId,
  decision: z.enum(["APPROVED", "REJECTED", "CHANGES_REQUESTED"]),
  reason: z.string().trim().min(3).max(1000),
}).strict();
