import { createHash } from "node:crypto";
import type { AdaptiveEvaluationTrigger, CompetencyDimension, SkillGapStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { calculateSkillGaps } from "@/lib/competency/gap-analysis";
import { evaluateCompetencies } from "@/lib/competency/scoring";
import { dimensionLabels, scoringConfigurationSchema } from "@/lib/competency/schema";
import { buildRoadmapItems } from "@/lib/roadmap/engine";
import { detectEvaluationChanges } from "./change-detection";

export async function requestEvaluationRun(userId: string, trigger: AdaptiveEvaluationTrigger, idempotencyKey: string) {
  try {
    return await prisma.adaptiveEvaluationRun.create({ data: { userId, trigger, idempotencyKey, status: "QUEUED" } });
  } catch {
    return prisma.adaptiveEvaluationRun.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
  }
}

export async function executeAdaptiveEvaluation(runId: string, beforeEvaluation?: (userId: string) => Promise<string | null>) {
  const claimed = await prisma.adaptiveEvaluationRun.updateMany({
    where: { id: runId, status: { in: ["QUEUED", "FAILED"] } },
    data: { status: "RUNNING", attempt: { increment: 1 }, startedAt: new Date(), finishedAt: null, errorCode: null },
  });
  if (claimed.count !== 1) return { status: "SKIPPED" as const };
  const run = await prisma.adaptiveEvaluationRun.findUnique({ where: { id: runId }, select: { id: true, userId: true } });
  if (!run) return { status: "SKIPPED" as const };

  try {
    const partialReasons: string[] = [];
    const sourcePartialReason = beforeEvaluation ? await beforeEvaluation(run.userId) : null;
    if (sourcePartialReason) partialReasons.push(sourcePartialReason);
    const [profile, weightVersion, activityRows, previousSnapshot] = await Promise.all([
      prisma.studentProfile.findUnique({ where: { userId: run.userId }, select: { placementGoal: true } }),
      prisma.competencyWeightVersion.findFirst({ where: { isActive: true }, orderBy: { version: "desc" } }),
      prisma.codingActivity.findMany({
        where: { connection: { userId: run.userId } }, orderBy: [{ retrievedAt: "asc" }, { id: "asc" }],
        select: { externalActivityId: true, externalProblemId: true, completionStatus: true, difficulty: true, topic: true, activityAt: true, connection: { select: { platform: true } } },
      }),
      prisma.competencySnapshot.findFirst({ where: { userId: run.userId }, orderBy: { createdAt: "desc" }, include: { scores: true } }),
    ]);
    if (!weightVersion) throw new EvaluationError("SCORING_CONFIGURATION_UNAVAILABLE", "No active scoring configuration is available.");
    const configuration = scoringConfigurationSchema.safeParse(weightVersion.configuration);
    if (!configuration.success) throw new EvaluationError("SCORING_CONFIGURATION_INVALID", "The active scoring configuration is invalid.");

    const activities = activityRows.map((activity) => ({ ...activity, platform: activity.connection.platform }));
    const asOfAt = new Date();
    asOfAt.setUTCHours(0, 0, 0, 0);
    const activityFingerprint = activities.map((activity) => ({
      platform: activity.platform, externalActivityId: activity.externalActivityId, externalProblemId: activity.externalProblemId,
      completionStatus: activity.completionStatus, difficulty: activity.difficulty, topic: activity.topic, activityAt: activity.activityAt?.toISOString() ?? null,
    })).sort((left, right) => `${left.platform}:${left.externalActivityId}`.localeCompare(`${right.platform}:${right.externalActivityId}`));
    const hasKnownActivityTime = activities.some((activity) => activity.activityAt !== null);
    const inputFingerprint = createHash("sha256").update(JSON.stringify({ weightVersionId: weightVersion.id, asOfAt: hasKnownActivityTime ? asOfAt.toISOString() : null, activities: activityFingerprint })).digest("hex");
    const competencyKey = { userId: run.userId, weightVersionId: weightVersion.id, inputFingerprint };
    let competency = await prisma.competencySnapshot.findUnique({ where: { userId_weightVersionId_inputFingerprint: competencyKey }, include: { scores: true } });
    if (!competency) {
      const calculated = evaluateCompetencies(activities, configuration.data, asOfAt);
      try {
        competency = await prisma.competencySnapshot.create({ data: {
          ...competencyKey, asOfAt, sourceActivityCount: activityRows.length,
          scores: { create: calculated.map((score) => ({ dimension: score.dimension, status: score.status, score: score.score, availableFeatureWeights: score.availableFeatureWeights, evidence: score.evidence, explanation: score.explanation })) },
        }, include: { scores: true } });
      } catch {
        competency = await prisma.competencySnapshot.findUnique({ where: { userId_weightVersionId_inputFingerprint: competencyKey }, include: { scores: true } });
        if (!competency) throw new EvaluationError("SNAPSHOT_SAVE_FAILED", "The competency snapshot could not be saved.");
      }
    }

    let gapSnapshotId: string | null = null;
    let roadmapVersionId: string | null = null;
    let gaps: Array<{ dimension: CompetencyDimension; status: SkillGapStatus; delta: number | null }> = [];
    let previousGap: { benchmarkVersionId: string; gaps: Array<{ dimension: CompetencyDimension; status: SkillGapStatus; delta: number | null }> } | null = null;
    let currentBenchmarkVersionId: string | null = null;
    if (!profile?.placementGoal) {
      partialReasons.push("No placement goal is selected, so gaps and roadmap were not recalculated.");
    } else {
      const previousGapRecord = await prisma.skillGapSnapshot.findFirst({ where: { userId: run.userId, placementGoal: profile.placementGoal }, orderBy: { createdAt: "desc" }, select: { benchmarkVersionId: true, gaps: { select: { dimension: true, status: true, delta: true } } } });
      previousGap = previousGapRecord ? { benchmarkVersionId: previousGapRecord.benchmarkVersionId, gaps: previousGapRecord.gaps.map((gap) => ({ dimension: gap.dimension, status: gap.status, delta: gap.delta === null ? null : Number(gap.delta) })) } : null;
      const benchmark = await prisma.benchmarkVersion.findFirst({ where: { placementGoal: profile.placementGoal, isActive: true }, orderBy: { version: "desc" }, include: { targets: true } });
      if (!benchmark) {
        partialReasons.push("No active benchmark exists for the selected placement goal.");
      } else {
        currentBenchmarkVersionId = benchmark.id;
        const gapKey = { userId: run.userId, competencySnapshotId: competency.id, benchmarkVersionId: benchmark.id };
        let gapSnapshot = await prisma.skillGapSnapshot.findUnique({ where: { userId_competencySnapshotId_benchmarkVersionId: gapKey }, include: { gaps: true } });
        if (!gapSnapshot) {
          const calculated = calculateSkillGaps(
            competency.scores.map((score) => ({ dimension: score.dimension, status: score.status, score: score.score === null ? null : Number(score.score) })),
            benchmark.targets.map((target) => ({ dimension: target.dimension, targetValue: Number(target.targetValue) })),
          );
          if (!calculated) {
            partialReasons.push("The active benchmark is incomplete, so no gap comparison was saved.");
          } else {
            try {
              gapSnapshot = await prisma.skillGapSnapshot.create({ data: { ...gapKey, placementGoal: profile.placementGoal, gaps: { create: calculated } }, include: { gaps: true } });
            } catch {
              gapSnapshot = await prisma.skillGapSnapshot.findUnique({ where: { userId_competencySnapshotId_benchmarkVersionId: gapKey }, include: { gaps: true } });
              if (!gapSnapshot) throw new EvaluationError("GAP_SNAPSHOT_SAVE_FAILED", "The skill-gap snapshot could not be saved.");
            }
          }
        }
        if (gapSnapshot) {
          gapSnapshotId = gapSnapshot.id;
          gaps = gapSnapshot.gaps.map((gap) => ({ dimension: gap.dimension, status: gap.status, delta: gap.delta === null ? null : Number(gap.delta) }));
          const topicRows = await prisma.learningTopic.findMany({
            where: { isActive: true, unit: { isActive: true, subject: { isActive: true } } }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
            include: {
              prerequisites: { include: { prerequisite: { select: { id: true, title: true } } } },
              resources: { where: { isActive: true }, orderBy: [{ kind: "asc" }, { title: "asc" }], select: { id: true, title: true, description: true, url: true, kind: true, difficulty: true } },
              progress: { where: { userId: run.userId }, select: { status: true } },
            },
          });
          const topics = topicRows.map((topic) => ({
            id: topic.id, title: topic.title, competencyDimension: topic.competencyDimension, sortOrder: topic.sortOrder, isActive: topic.isActive,
            prerequisites: topic.prerequisites.map(({ prerequisite }) => ({ id: prerequisite.id, title: prerequisite.title })),
            resources: topic.resources, progressStatus: topic.progress[0]?.status ?? null,
          }));
          const plan = buildRoadmapItems(topics, gapSnapshot.gaps.map((gap) => ({ dimension: gap.dimension, status: gap.status, priorityRank: gap.priorityRank })));
          if (plan.error) {
            partialReasons.push("Roadmap generation needs an administrator to review prerequisite data.");
          } else {
            const roadmapFingerprint = createHash("sha256").update(JSON.stringify({ placementGoal: profile.placementGoal, competencySnapshotId: competency.id, skillGapSnapshotId: gapSnapshot.id, items: plan.items })).digest("hex");
            const existing = await prisma.roadmapVersion.findFirst({ where: { userId: run.userId, isCurrent: true }, select: { id: true, inputFingerprint: true } });
            if (existing?.inputFingerprint === roadmapFingerprint) {
              roadmapVersionId = existing.id;
            } else {
              const previousItems = existing ? await prisma.roadmapItem.findMany({ where: { roadmapVersionId: existing.id }, select: { topicId: true, priority: true } }) : [];
              const previousByTopic = new Map(previousItems.map((item) => [item.topicId, item]));
              const nextTopicIds = new Set(plan.items.map((item) => item.topicId));
              const changeCount = plan.items.filter((item) => !previousByTopic.has(item.topicId)).length + previousItems.filter((item) => !nextTopicIds.has(item.topicId)).length + plan.items.filter((item) => previousByTopic.has(item.topicId) && previousByTopic.get(item.topicId)?.priority !== item.priority).length;
              const latestVersion = await prisma.roadmapVersion.findFirst({ where: { userId: run.userId }, orderBy: { version: "desc" }, select: { version: true } });
              const placementGoal = profile.placementGoal;
              const created = await prisma.$transaction(async (tx) => {
                await tx.roadmapVersion.updateMany({ where: { userId: run.userId, isCurrent: true }, data: { isCurrent: false } });
                return tx.roadmapVersion.create({ data: {
                  userId: run.userId, competencySnapshotId: competency.id, skillGapSnapshotId: gapSnapshot.id, placementGoal,
                  version: (latestVersion?.version ?? 0) + 1, inputFingerprint: roadmapFingerprint,
                  changeSummary: `Adaptive evaluation refreshed the roadmap with ${changeCount} topic or priority changes.`, isCurrent: true,
                  items: { create: plan.items },
                }, select: { id: true } });
              });
              roadmapVersionId = created.id;
            }
          }
        }
      }
    }

    const changes = detectEvaluationChanges({
      previousScores: previousSnapshot?.scores.map((score) => ({ dimension: score.dimension, status: score.status, score: score.score === null ? null : Number(score.score) })) ?? null,
      currentScores: competency.scores.map((score) => ({ dimension: score.dimension, status: score.status, score: score.score === null ? null : Number(score.score) })),
      previousBenchmarkId: previousGap?.benchmarkVersionId ?? null,
      currentBenchmarkId: currentBenchmarkVersionId,
      previousGaps: previousGap?.gaps ?? null,
      currentGaps: gaps,
    });
    const changedDimensions = changes.changedDimensions.map((dimension) => dimensionLabels[dimension]);
    if (changes.meaningfulChange) {
      const detail = changedDimensions.length ? `Updated evidence changed: ${changedDimensions.join(", ")}.` : "Your latest evaluation changed your goal-specific gaps.";
      await prisma.userNotification.createMany({ data: [{
        userId: run.userId, type: "EVALUATION_CHANGED", title: "Your preparation profile changed",
        body: `${detail} Review your competency profile, gaps, and roadmap.`, href: "/competency", dedupeKey: `adaptive-run:${run.id}`,
      }], skipDuplicates: true });
    }
    const status = partialReasons.length ? "PARTIAL" : "SUCCEEDED";
    const summary = partialReasons.length ? `Competency profile and available comparisons were updated. ${partialReasons.join(" ")}` : changes.meaningfulChange ? `Evaluation found changes in ${changedDimensions.join(", ") || "goal-specific gaps"}.` : "Evaluation completed; no meaningful competency or gap changes were detected.";
    await prisma.adaptiveEvaluationRun.update({ where: { id: run.id }, data: {
      status, finishedAt: new Date(), competencySnapshotId: competency.id, skillGapSnapshotId: gapSnapshotId,
      roadmapVersionId, summary: summary.slice(0, 1000), errorCode: null,
    } });
    return { status, summary };
  } catch (error) {
    const errorCode = error instanceof EvaluationError ? error.code : "EVALUATION_FAILED";
    const summary = error instanceof EvaluationError ? error.message : "Evaluation failed unexpectedly. Try again later.";
    await prisma.adaptiveEvaluationRun.update({ where: { id: run.id }, data: { status: "FAILED", finishedAt: new Date(), errorCode, summary } });
    return { status: "FAILED" as const, summary };
  }
}

class EvaluationError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}
