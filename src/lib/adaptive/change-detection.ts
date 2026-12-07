import type { CompetencyDimension, CompetencyScoreStatus, SkillGapStatus } from "@/generated/prisma/client";

export type EvaluationScoreEvidence = { dimension: CompetencyDimension; status: CompetencyScoreStatus; score: number | null };
export type EvaluationGapEvidence = { dimension: CompetencyDimension; status: SkillGapStatus; delta: number | null };

export function detectEvaluationChanges(input: {
  previousScores: EvaluationScoreEvidence[] | null;
  currentScores: EvaluationScoreEvidence[];
  previousBenchmarkId: string | null;
  currentBenchmarkId: string | null;
  previousGaps: EvaluationGapEvidence[] | null;
  currentGaps: EvaluationGapEvidence[];
}) {
  const changedDimensions = input.previousScores
    ? input.currentScores.filter((score) => {
        const previous = input.previousScores?.find((item) => item.dimension === score.dimension);
        return !previous || previous.status !== score.status || previous.score !== score.score;
      }).map((score) => score.dimension)
    : [];
  const gapsChanged = input.currentGaps.length > 0 && (
    !input.previousGaps || input.previousBenchmarkId !== input.currentBenchmarkId || input.currentGaps.some((gap) => {
      const previous = input.previousGaps?.find((item) => item.dimension === gap.dimension);
      return !previous || previous.status !== gap.status || previous.delta !== gap.delta;
    })
  );
  return { changedDimensions, gapsChanged, meaningfulChange: changedDimensions.length > 0 || gapsChanged };
}
