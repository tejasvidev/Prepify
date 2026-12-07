import { z } from "zod";
import { dimensions } from "@/lib/competency/schema";

export const benchmarkGoals = ["SERVICE_BASED_SDE", "PRODUCT_BASED_SDE", "CORE_ANALYST"] as const;
const targetValueSchema = z.number().min(0).max(100).refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8, "Targets support at most two decimal places.");

export const benchmarkInputSchema = z.object({
  placementGoal: z.enum(benchmarkGoals),
  label: z.string().trim().min(3).max(120),
  rationale: z.string().trim().min(10).max(1000),
  targets: z.object({
    DSA: targetValueSchema,
    CONSISTENCY: targetValueSchema,
    PRACTICE_DEPTH: targetValueSchema,
    TOPIC_BREADTH: targetValueSchema,
  }).strict(),
}).strict();

export type BenchmarkInput = z.infer<typeof benchmarkInputSchema>;
export type BenchmarkDimension = (typeof dimensions)[number];
