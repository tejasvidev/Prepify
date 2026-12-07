import type { CompetencyDimension, CompetencyScoreStatus } from "@/generated/prisma/client";

export const competencyDimensionOrder: CompetencyDimension[] = ["DSA", "CONSISTENCY", "PRACTICE_DEPTH", "TOPIC_BREADTH"];

export type SkillGapResult = {
  dimension: CompetencyDimension;
  status: "GAP" | "ON_TARGET" | "STRENGTH" | "UNAVAILABLE";
  learnerValue: number | null;
  targetValue: number;
  delta: number | null;
  priorityRank: number | null;
  explanation: string;
};

type ScoreInput = { dimension: CompetencyDimension; status: CompetencyScoreStatus; score: number | null };
type TargetInput = { dimension: CompetencyDimension; targetValue: number };

export function calculateSkillGaps(scores: ScoreInput[], targets: TargetInput[]): SkillGapResult[] | null {
  const scoreByDimension = new Map(scores.map((score) => [score.dimension, score]));
  const targetByDimension = new Map(targets.map((target) => [target.dimension, target.targetValue]));
  if (competencyDimensionOrder.some((dimension) => !targetByDimension.has(dimension))) return null;

  const results = competencyDimensionOrder.map((dimension): SkillGapResult => {
    const score = scoreByDimension.get(dimension);
    const targetValue = targetByDimension.get(dimension);
    if (targetValue === undefined) throw new Error("Validated target unexpectedly missing");
    if (score?.status !== "AVAILABLE" || score.score === null) {
      return { dimension, status: "UNAVAILABLE", learnerValue: null, targetValue, delta: null, priorityRank: null, explanation: "No available competency score exists for this dimension, so no numeric gap is calculated." };
    }
    const learnerValue = score.score;
    const delta = Math.round((targetValue - learnerValue) * 100) / 100;
    const status = delta > 0 ? "GAP" : delta < 0 ? "STRENGTH" : "ON_TARGET";
    const explanation = delta > 0
      ? `Learner score is ${delta.toFixed(2)} points below this reference target.`
      : delta < 0
        ? `Learner score is ${Math.abs(delta).toFixed(2)} points above this reference target.`
        : "Learner score equals this reference target.";
    return { dimension, status, learnerValue, targetValue, delta, priorityRank: null, explanation };
  });

  const rankedGaps = results.filter((result) => result.status === "GAP").sort(
    (left, right) => (right.delta ?? 0) - (left.delta ?? 0) || competencyDimensionOrder.indexOf(left.dimension) - competencyDimensionOrder.indexOf(right.dimension),
  );
  rankedGaps.forEach((gap, index) => { gap.priorityRank = index + 1; });
  return results;
}
