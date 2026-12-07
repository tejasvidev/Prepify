import type { CompetencyDimension, CompetencyScoreStatus } from "@/generated/prisma/client";
import type { ScoringConfiguration } from "./schema";

export type ScoringActivity = {
  platform: string;
  externalActivityId: string;
  externalProblemId: string | null;
  completionStatus: string | null;
  difficulty: string | null;
  topic: string | null;
  activityAt: Date | null;
};

export type DimensionResult = {
  dimension: CompetencyDimension;
  status: CompetencyScoreStatus;
  score: number | null;
  availableFeatureWeights: Record<string, number>;
  evidence: Record<string, number | string | null>;
  explanation: string;
};

type ProblemEvidence = {
  key: string;
  platform: string;
  solved: boolean;
  statusKnown: boolean;
  difficulty: string | null;
  topics: Set<string>;
  dates: Set<string>;
};

const solvedStatuses = new Set(["solved", "accepted", "success", "completed"]);
const difficultyPoints: Record<string, number> = { easy: 25, medium: 65, hard: 100 };
const dimensionOrder: CompetencyDimension[] = ["DSA", "CONSISTENCY", "PRACTICE_DEPTH", "TOPIC_BREADTH"];

function normalizedTopic(value: string) {
  return value.trim().toLocaleLowerCase("en-US");
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function evaluateCompetencies(activities: ScoringActivity[], configuration: ScoringConfiguration, asOf: Date): DimensionResult[] {
  const problems = new Map<string, ProblemEvidence>();
  const allDates = new Set<string>();
  const allTopics = new Set<string>();
  for (const activity of activities) {
    const key = `${activity.platform}:${activity.externalProblemId ?? activity.externalActivityId}`;
    const problem = problems.get(key) ?? { key, platform: activity.platform, solved: false, statusKnown: false, difficulty: null, topics: new Set<string>(), dates: new Set<string>() };
    const status = activity.completionStatus?.trim().toLocaleLowerCase("en-US") ?? "";
    if (status) {
      problem.statusKnown = true;
      if (solvedStatuses.has(status)) problem.solved = true;
    }
    const difficulty = activity.difficulty?.trim().toLocaleLowerCase("en-US") ?? "";
    if (difficulty in difficultyPoints) problem.difficulty = difficulty;
    const topic = activity.topic ? normalizedTopic(activity.topic) : "";
    if (topic) { problem.topics.add(topic); allTopics.add(topic); }
    if (activity.activityAt) {
      const day = dateKey(activity.activityAt);
      problem.dates.add(day);
      allDates.add(day);
    }
    problems.set(key, problem);
  }

  const distinctProblems = [...problems.values()];
  const solved = distinctProblems.filter((problem) => problem.solved);
  const statusesKnown = distinctProblems.filter((problem) => problem.statusKnown).length;
  const solvedWithDifficulty = solved.filter((problem) => problem.difficulty !== null);
  const knownTimestampCount = distinctProblems.filter((problem) => problem.dates.size > 0).length;
  const activeDaysLast28 = [...allDates].filter((day) => {
    const age = (asOf.getTime() - Date.parse(`${day}T00:00:00.000Z`)) / 86_400_000;
    return age >= 0 && age < 28;
  }).length;
  const latestDate = [...allDates].sort().at(-1);
  const ageDays = latestDate ? Math.max(0, (asOf.getTime() - Date.parse(`${latestDate}T00:00:00.000Z`)) / 86_400_000) : null;
  const scores: Record<string, number | null> = {
    solved: statusesKnown > 0 ? Math.min(solved.length / configuration.normalization.solvedCountForFullScore, 1) * 100 : null,
    difficulty: solvedWithDifficulty.length > 0 ? solvedWithDifficulty.reduce((sum, problem) => sum + difficultyPoints[problem.difficulty ?? ""], 0) / solvedWithDifficulty.length : null,
    recency: ageDays === null ? null : 100 * (0.5 ** (ageDays / configuration.normalization.recencyHalfLifeDays)),
    coverage: allTopics.size > 0 ? Math.min(allTopics.size / configuration.normalization.topicCountForFullScore, 1) * 100 : null,
    practiceDays: knownTimestampCount > 0 ? Math.min(activeDaysLast28 / configuration.normalization.practiceDaysForFullScore, 1) * 100 : null,
  };
  const evidenceCounts = {
    activities: activities.length,
    distinctProblems: distinctProblems.length,
    solved: solved.length,
    solvedWithDifficulty: solvedWithDifficulty.length,
    topics: allTopics.size,
    practiceDaysLast28: activeDaysLast28,
    timestampedProblems: knownTimestampCount,
  };

  return dimensionOrder.map((dimension) => {
    const weights = configuration.weights[dimension];
    const isConsistency = dimension === "CONSISTENCY";
    const solvedForFeature = isConsistency ? scores.practiceDays : scores.solved;
    const featureValues: Record<string, number | null> = { ...scores, solved: solvedForFeature };
    const availableEntries = Object.entries(weights).filter(([feature, weight]) => weight > 0 && featureValues[feature] !== null);
    const availableWeightTotal = availableEntries.reduce((sum, [, weight]) => sum + weight, 0);
    const normalizedWeights = Object.fromEntries(availableEntries.map(([feature, weight]) => [feature, weight / availableWeightTotal]));
    const componentScore = availableWeightTotal > 0 ? availableEntries.reduce((sum, [feature, weight]) => sum + (featureValues[feature] ?? 0) * weight, 0) / availableWeightTotal : null;
    const minimumMet = dimension === "DSA"
      ? statusesKnown >= configuration.normalization.minimumStatusKnownProblemsForDsa
      : dimension === "CONSISTENCY"
        ? activeDaysLast28 >= configuration.normalization.minimumPracticeDays
        : dimension === "PRACTICE_DEPTH"
          ? solvedWithDifficulty.length >= configuration.normalization.minimumSolvedWithDifficulty
          : allTopics.size >= configuration.normalization.minimumDistinctTopics;
    const status: CompetencyScoreStatus = minimumMet && componentScore !== null ? "AVAILABLE" : "INSUFFICIENT_EVIDENCE";
    const rounded = componentScore === null ? null : Math.round(componentScore * 100) / 100;
    const reason = dimension === "DSA"
      ? `${solved.length} distinct solved problems, ${allTopics.size} topics, ${solvedWithDifficulty.length} with known difficulty.`
      : dimension === "CONSISTENCY"
        ? `${activeDaysLast28} practice days in the trailing 28-day window; latest timestamp ${ageDays === null ? "unavailable" : `${Math.floor(ageDays)} days ago`}.`
        : dimension === "PRACTICE_DEPTH"
          ? `${solvedWithDifficulty.length} solved problems have known difficulty; easy/medium/hard values contribute 25/65/100.`
          : `${allTopics.size} distinct reported topics across ${distinctProblems.length} deduplicated platform problems.`;
    return {
      dimension,
      status,
      score: status === "AVAILABLE" ? rounded : null,
      availableFeatureWeights: normalizedWeights,
      evidence: { ...evidenceCounts, featureSolved: scores.solved, featurePracticeDays: scores.practiceDays, featureDifficulty: scores.difficulty, featureRecency: scores.recency, featureCoverage: scores.coverage },
      explanation: status === "AVAILABLE" ? reason : `Insufficient evidence for this dimension. ${reason}`,
    };
  });
}
