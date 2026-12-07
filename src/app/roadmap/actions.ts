"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { buildRoadmapItems, roadmapPrerequisitesSchema } from "@/lib/roadmap/engine";

const roadmapStatusSchema = z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]);
const idSchema = z.string().trim().min(1).max(191);

export async function generateRoadmap() {
  const student = await requireStudent();
  const profile = await prisma.studentProfile.findUnique({ where: { userId: student.id }, select: { placementGoal: true } });
  if (!profile?.placementGoal) redirect("/onboarding");
  const placementGoal = profile.placementGoal;
  const latestCompetency = await prisma.competencySnapshot.findFirst({ where: { userId: student.id }, orderBy: { createdAt: "desc" }, select: { id: true } });
  if (!latestCompetency) redirect("/roadmap?notice=competency-unavailable");
  const gapSnapshot = await prisma.skillGapSnapshot.findFirst({
    where: { userId: student.id, placementGoal, competencySnapshotId: latestCompetency.id, benchmarkVersion: { placementGoal, isActive: true } },
    orderBy: { createdAt: "desc" }, include: { gaps: true },
  });
  if (!gapSnapshot) redirect("/roadmap?notice=gaps-unavailable");

  const topicRows = await prisma.learningTopic.findMany({
    where: { isActive: true, unit: { isActive: true, subject: { isActive: true } } },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: {
      prerequisites: { include: { prerequisite: { select: { id: true, title: true } } } },
      resources: { where: { isActive: true }, orderBy: [{ kind: "asc" }, { title: "asc" }], select: { id: true, title: true, description: true, url: true, kind: true, difficulty: true } },
      progress: { where: { userId: student.id }, select: { status: true } },
    },
  });
  const topics = topicRows.map((topic) => ({
    id: topic.id, title: topic.title, competencyDimension: topic.competencyDimension,
    sortOrder: topic.sortOrder, isActive: topic.isActive,
    prerequisites: topic.prerequisites.map(({ prerequisite }) => ({ id: prerequisite.id, title: prerequisite.title })),
    resources: topic.resources, progressStatus: topic.progress[0]?.status ?? null,
  }));
  const plan = buildRoadmapItems(topics, gapSnapshot.gaps.map((gap) => ({ dimension: gap.dimension, status: gap.status, priorityRank: gap.priorityRank })));
  if (plan.error === "missing-prerequisite") redirect("/roadmap?notice=catalog-prerequisite-missing");
  if (plan.error === "prerequisite-cycle") redirect("/roadmap?notice=catalog-prerequisite-cycle");

  const inputFingerprint = createHash("sha256").update(JSON.stringify({ placementGoal, competencySnapshotId: latestCompetency.id, skillGapSnapshotId: gapSnapshot.id, items: plan.items })).digest("hex");
  const existing = await prisma.roadmapVersion.findFirst({ where: { userId: student.id, isCurrent: true }, select: { id: true, inputFingerprint: true } });
  if (existing?.inputFingerprint === inputFingerprint) redirect("/roadmap?notice=already-current");
  const previous = existing ? await prisma.roadmapVersion.findUnique({ where: { id: existing.id }, include: { items: { include: { topic: { select: { title: true } } } } } }) : null;
  const newTopicIds = new Set(plan.items.map((item) => item.topicId));
  const previousByTopic = new Map((previous?.items ?? []).map((item) => [item.topicId, item]));
  const added = plan.items.filter((item) => !previousByTopic.has(item.topicId));
  const removed = (previous?.items ?? []).filter((item) => !newTopicIds.has(item.topicId));
  const reprioritized = plan.items.filter((item) => previousByTopic.has(item.topicId) && previousByTopic.get(item.topicId)?.priority !== item.priority);
  const changeSummary = previous
    ? [
        added.length ? `Added: ${added.map((item) => topics.find((topic) => topic.id === item.topicId)?.title ?? "topic").join(", ")}.` : "No topics added.",
        removed.length ? `Removed: ${removed.map((item) => `${item.topic.title}${item.status === "COMPLETED" ? " (completed)" : " (no longer selected by current gap/catalog rules)"}`).join(", ")}.` : "No topics removed.",
        reprioritized.length ? `Priority changed for: ${reprioritized.map((item) => topics.find((topic) => topic.id === item.topicId)?.title ?? "topic").join(", ")}.` : "No priorities changed.",
      ].join(" ").slice(0, 2000)
    : `Initial roadmap for ${placementGoal.replaceAll("_", " ")} generated from competency snapshot ${latestCompetency.id} and skill-gap snapshot ${gapSnapshot.id}.`;

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.roadmapVersion.findFirst({ where: { userId: student.id, isCurrent: true }, select: { inputFingerprint: true } });
      if (current?.inputFingerprint === inputFingerprint) return;
      const latestVersion = await tx.roadmapVersion.findFirst({ where: { userId: student.id }, orderBy: { version: "desc" }, select: { version: true } });
      await tx.roadmapVersion.updateMany({ where: { userId: student.id, isCurrent: true }, data: { isCurrent: false } });
      await tx.roadmapVersion.create({ data: {
        userId: student.id, competencySnapshotId: latestCompetency.id, skillGapSnapshotId: gapSnapshot.id,
        placementGoal, version: (latestVersion?.version ?? 0) + 1,
        inputFingerprint, changeSummary, isCurrent: true,
        items: { create: plan.items },
      } });
    });
  } catch {
    const raced = await prisma.roadmapVersion.findFirst({ where: { userId: student.id, isCurrent: true }, select: { inputFingerprint: true } });
    if (raced?.inputFingerprint !== inputFingerprint) redirect("/roadmap?notice=generation-failed");
    redirect("/roadmap?notice=already-current");
  }
  revalidatePath("/roadmap"); revalidatePath("/dashboard");
  redirect(plan.items.length ? "/roadmap?notice=generated" : "/roadmap?notice=no-recommendations");
}

export async function updateRoadmapItemStatus(formData: FormData) {
  const student = await requireStudent();
  const itemId = idSchema.safeParse(formData.get("itemId"));
  const status = roadmapStatusSchema.safeParse(formData.get("status"));
  if (!itemId.success || !status.success) redirect("/roadmap?notice=invalid-status");
  const item = await prisma.roadmapItem.findFirst({ where: { id: itemId.data, roadmapVersion: { userId: student.id, isCurrent: true } }, select: { id: true, topicId: true, prerequisites: true } });
  if (!item) redirect("/roadmap?notice=item-unavailable");
  const prerequisites = roadmapPrerequisitesSchema.safeParse(item.prerequisites);
  if (!prerequisites.success) redirect("/roadmap?notice=item-unavailable");
  const prerequisiteIds = prerequisites.data.map((prerequisite) => prerequisite.id);
  if (status.data !== "NOT_STARTED" && prerequisiteIds.length) {
    const completed = await prisma.learnerTopicProgress.findMany({ where: { userId: student.id, topicId: { in: prerequisiteIds }, status: "completed" }, select: { topicId: true } });
    if (new Set(completed.map((row) => row.topicId)).size !== prerequisiteIds.length) redirect("/roadmap?notice=prerequisites-incomplete");
  }
  const now = new Date();
  const progressStatus = status.data === "COMPLETED" ? "completed" : status.data === "IN_PROGRESS" ? "in_progress" : "not_started";
  try {
    await prisma.$transaction(async (tx) => {
      await tx.roadmapItem.update({ where: { id: item.id }, data: { status: status.data } });
      const oldProgress = await tx.learnerTopicProgress.findUnique({ where: { userId_topicId: { userId: student.id, topicId: item.topicId } }, select: { startedAt: true } });
      await tx.learnerTopicProgress.upsert({
        where: { userId_topicId: { userId: student.id, topicId: item.topicId } },
        create: { userId: student.id, topicId: item.topicId, status: progressStatus, startedAt: status.data === "NOT_STARTED" ? null : now, completedAt: status.data === "COMPLETED" ? now : null },
        update: { status: progressStatus, startedAt: status.data === "NOT_STARTED" ? null : oldProgress?.startedAt ?? now, completedAt: status.data === "COMPLETED" ? now : null },
      });
    });
  } catch { redirect("/roadmap?notice=status-save-failed"); }
  revalidatePath("/roadmap"); revalidatePath("/learn"); revalidatePath("/dashboard"); redirect("/roadmap?notice=status-saved");
}
