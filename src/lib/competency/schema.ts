import { z } from "zod";

export const dimensions = ["DSA", "CONSISTENCY", "PRACTICE_DEPTH", "TOPIC_BREADTH"] as const;
export const features = ["solved", "difficulty", "recency", "coverage"] as const;

export const dimensionLabels: Record<(typeof dimensions)[number], string> = {
  DSA: "Data Structures and Algorithms",
  CONSISTENCY: "Problem-Solving Consistency",
  PRACTICE_DEPTH: "Coding Practice Depth",
  TOPIC_BREADTH: "Topic Coverage Breadth",
};

const featureWeightSchema = z.object({
  solved: z.number().int().min(0).max(1000),
  difficulty: z.number().int().min(0).max(1000),
  recency: z.number().int().min(0).max(1000),
  coverage: z.number().int().min(0).max(1000),
}).strict().refine((weights) => Object.values(weights).reduce((total, value) => total + value, 0) === 1000, "Each dimension's weights must total 1000 basis points.");

export const weightsSchema = z.object({
  DSA: featureWeightSchema,
  CONSISTENCY: featureWeightSchema,
  PRACTICE_DEPTH: featureWeightSchema,
  TOPIC_BREADTH: featureWeightSchema,
}).strict();

export const scoringConfigurationSchema = z.object({
  weights: weightsSchema,
  normalization: z.object({
    solvedCountForFullScore: z.number().int().positive(),
    topicCountForFullScore: z.number().int().positive(),
    practiceDaysForFullScore: z.number().int().positive(),
    recencyHalfLifeDays: z.number().int().positive(),
    minimumStatusKnownProblemsForDsa: z.number().int().positive(),
    minimumPracticeDays: z.number().int().positive(),
    minimumSolvedWithDifficulty: z.number().int().positive(),
    minimumDistinctTopics: z.number().int().positive(),
  }).strict(),
}).strict();

export type WeightMatrix = z.infer<typeof weightsSchema>;
export type ScoringConfiguration = z.infer<typeof scoringConfigurationSchema>;

export const provisionalConfiguration: ScoringConfiguration = {
  weights: {
    DSA: { solved: 250, difficulty: 250, recency: 100, coverage: 400 },
    CONSISTENCY: { solved: 200, difficulty: 0, recency: 800, coverage: 0 },
    PRACTICE_DEPTH: { solved: 150, difficulty: 700, recency: 100, coverage: 50 },
    TOPIC_BREADTH: { solved: 100, difficulty: 0, recency: 100, coverage: 800 },
  },
  normalization: {
    solvedCountForFullScore: 50,
    topicCountForFullScore: 8,
    practiceDaysForFullScore: 14,
    recencyHalfLifeDays: 30,
    minimumStatusKnownProblemsForDsa: 5,
    minimumPracticeDays: 2,
    minimumSolvedWithDifficulty: 3,
    minimumDistinctTopics: 2,
  },
};
