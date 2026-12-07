"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { scoringConfigurationSchema } from "@/lib/competency/schema";
import { evaluateCompetencies } from "@/lib/competency/scoring";

export async function recalculateCompetency() {
  const student = await requireStudent();
  const weightVersion = await prisma.competencyWeightVersion.findFirst({ where: { isActive: true }, orderBy: { version: "desc" } });
  if (!weightVersion) redirect("/competency?notice=configuration-unavailable");
  const parsedConfiguration = scoringConfigurationSchema.safeParse(weightVersion.configuration);
  if (!parsedConfiguration.success) redirect("/competency?notice=configuration-unavailable");

  const activityRows = await prisma.codingActivity.findMany({
    where: { connection: { userId: student.id } },
    orderBy: [{ retrievedAt: "asc" }, { id: "asc" }],
    select: { externalActivityId: true, externalProblemId: true, completionStatus: true, difficulty: true, topic: true, activityAt: true, connection: { select: { platform: true } } },
  });
  const activities = activityRows.map((activity) => ({ ...activity, platform: activity.connection.platform }));
  const asOfAt = new Date();
  asOfAt.setUTCHours(0, 0, 0, 0);
  const fingerprintData = activities.map((activity) => ({
    platform: activity.platform,
    externalActivityId: activity.externalActivityId,
    externalProblemId: activity.externalProblemId,
    completionStatus: activity.completionStatus,
    difficulty: activity.difficulty,
    topic: activity.topic,
    activityAt: activity.activityAt?.toISOString() ?? null,
  })).sort((left, right) => `${left.platform}:${left.externalActivityId}`.localeCompare(`${right.platform}:${right.externalActivityId}`));
  const hasKnownActivityTime = activities.some((activity) => activity.activityAt !== null);
  const inputFingerprint = createHash("sha256").update(JSON.stringify({ weightVersionId: weightVersion.id, asOfAt: hasKnownActivityTime ? asOfAt.toISOString() : null, activities: fingerprintData })).digest("hex");
  const uniqueKey = { userId: student.id, weightVersionId: weightVersion.id, inputFingerprint };
  const existing = await prisma.competencySnapshot.findUnique({ where: { userId_weightVersionId_inputFingerprint: uniqueKey }, select: { id: true } });
  if (existing) redirect("/competency?notice=already-current");

  const results = evaluateCompetencies(activities, parsedConfiguration.data, asOfAt);
  let saved = false;
  try {
    await prisma.competencySnapshot.create({ data: {
      ...uniqueKey,
      asOfAt,
      sourceActivityCount: activityRows.length,
      scores: { create: results.map((result) => ({
        dimension: result.dimension,
        status: result.status,
        score: result.score,
        availableFeatureWeights: result.availableFeatureWeights,
        evidence: result.evidence,
        explanation: result.explanation,
      })) },
    } });
    saved = true;
  } catch {
    const racedSnapshot = await prisma.competencySnapshot.findUnique({ where: { userId_weightVersionId_inputFingerprint: uniqueKey }, select: { id: true } });
    if (!racedSnapshot) redirect("/competency?notice=calculation-failed");
  }
  if (saved) {
    revalidatePath("/competency");
    revalidatePath("/dashboard");
    redirect(activityRows.length === 0 ? "/competency?notice=no-activity" : "/competency?notice=calculated");
  }
  redirect("/competency?notice=already-current");
}
