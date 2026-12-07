"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { calculateSkillGaps as computeSkillGapResults } from "@/lib/competency/gap-analysis";

export async function calculateSkillGaps() {
  const student = await requireStudent();
  const profile = await prisma.studentProfile.findUnique({ where: { userId: student.id }, select: { placementGoal: true } });
  if (!profile?.placementGoal) redirect("/onboarding");
  const benchmark = await prisma.benchmarkVersion.findFirst({ where: { placementGoal: profile.placementGoal, isActive: true }, orderBy: { version: "desc" }, include: { targets: true } });
  if (!benchmark) redirect("/gaps?notice=benchmark-unavailable");
  const competency = await prisma.competencySnapshot.findFirst({ where: { userId: student.id }, orderBy: { createdAt: "desc" }, include: { scores: true } });
  if (!competency) redirect("/gaps?notice=competency-unavailable");
  const uniqueKey = { userId: student.id, competencySnapshotId: competency.id, benchmarkVersionId: benchmark.id };
  const existing = await prisma.skillGapSnapshot.findUnique({ where: { userId_competencySnapshotId_benchmarkVersionId: uniqueKey }, select: { id: true } });
  if (existing) redirect("/gaps?notice=already-current");

  const computed = computeSkillGapResults(
    competency.scores.map((score) => ({ dimension: score.dimension, status: score.status, score: score.score === null ? null : Number(score.score) })),
    benchmark.targets.map((target) => ({ dimension: target.dimension, targetValue: Number(target.targetValue) })),
  );
  if (!computed) redirect("/gaps?notice=benchmark-unavailable");
  try {
    await prisma.skillGapSnapshot.create({ data: { ...uniqueKey, placementGoal: profile.placementGoal, gaps: { create: computed } } });
  } catch {
    const racedSnapshot = await prisma.skillGapSnapshot.findUnique({ where: { userId_competencySnapshotId_benchmarkVersionId: uniqueKey }, select: { id: true } });
    if (!racedSnapshot) redirect("/gaps?notice=calculation-failed");
    redirect("/gaps?notice=already-current");
  }
  revalidatePath("/gaps");
  revalidatePath("/dashboard");
  redirect("/gaps?notice=calculated");
}
