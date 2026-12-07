"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin, requireStudent } from "@/lib/auth-guards";
import { learningRecordIdSchema, learningResourceSchema, learningTopicSchema, learningUnitSchema } from "@/lib/learning-schema";
import { dimensions } from "@/lib/competency/schema";

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
}
function value(form: FormData, key: string) { const item = form.get(key); return typeof item === "string" ? item : ""; }
function refreshCatalog() { revalidatePath("/admin/learning"); revalidatePath("/learn"); revalidatePath("/admin/audit"); }

export async function createLearningUnit(form: FormData) {
  const admin = await requireAdmin();
  const parsed = learningUnitSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/learning?notice=invalid-unit");
  const subject = await prisma.subject.findUnique({ where: { id: parsed.data.subjectId }, select: { id: true, isActive: true } });
  if (!subject?.isActive) redirect("/admin/learning?notice=invalid-subject");
  try {
    await prisma.$transaction(async (tx) => {
      const unit = await tx.learningUnit.create({ data: { ...parsed.data, description: parsed.data.description || null, slug: slugify(parsed.data.title) } });
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "learning-unit.created", targetType: "learning-unit", targetId: unit.id, details: { title: unit.title, subjectId: unit.subjectId } } });
    });
  } catch { redirect("/admin/learning?notice=unit-conflict"); }
  refreshCatalog(); redirect("/admin/learning?notice=unit-created");
}

export async function createLearningTopic(form: FormData) {
  const admin = await requireAdmin();
  const parsed = learningTopicSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/learning?notice=invalid-topic");
  const unit = await prisma.learningUnit.findFirst({ where: { id: parsed.data.unitId, isActive: true, subject: { isActive: true } }, select: { id: true } });
  if (!unit) redirect("/admin/learning?notice=invalid-unit");
  if (parsed.data.parentId) {
    const parent = await prisma.learningTopic.findUnique({ where: { id: parsed.data.parentId }, select: { id: true, unitId: true, parentId: true, isActive: true } });
    if (!parent?.isActive || parent.unitId !== unit.id || parent.parentId !== null) redirect("/admin/learning?notice=invalid-parent");
  }
  try {
    await prisma.$transaction(async (tx) => {
      const topic = await tx.learningTopic.create({ data: { ...parsed.data, competencyDimension: parsed.data.competencyDimension || null, parentId: parsed.data.parentId || null, description: parsed.data.description || null, slug: slugify(parsed.data.title) } });
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "learning-topic.created", targetType: "learning-topic", targetId: topic.id, details: { title: topic.title, unitId: topic.unitId, parentId: topic.parentId, competencyDimension: topic.competencyDimension } } });
    });
  } catch { redirect("/admin/learning?notice=topic-conflict"); }
  refreshCatalog(); redirect("/admin/learning?notice=topic-created");
}

export async function updateTopicDimension(form: FormData) {
  const admin = await requireAdmin();
  const topicId = learningRecordIdSchema.safeParse(form.get("topicId"));
  const dimension = form.get("competencyDimension");
  const selectedDimension = dimensions.find((allowed) => allowed === dimension);
  if (!topicId.success || typeof dimension !== "string" || (dimension !== "" && selectedDimension === undefined)) redirect("/admin/learning?notice=invalid-topic-dimension");
  const topic = await prisma.learningTopic.findUnique({ where: { id: topicId.data }, select: { id: true, competencyDimension: true } });
  if (!topic) redirect("/admin/learning?notice=invalid-topic-dimension");
  const competencyDimension = selectedDimension ?? null;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.learningTopic.update({ where: { id: topic.id }, data: { competencyDimension } });
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "learning-topic.dimension-updated", targetType: "learning-topic", targetId: topic.id, details: { from: topic.competencyDimension, to: competencyDimension } } });
    });
  } catch { redirect("/admin/learning?notice=record-error"); }
  refreshCatalog(); revalidatePath("/roadmap"); redirect("/admin/learning?notice=dimension-updated");
}

export async function createLearningResource(form: FormData) {
  const admin = await requireAdmin();
  const parsed = learningResourceSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/learning?notice=invalid-resource");
  const topic = await prisma.learningTopic.findFirst({ where: { id: parsed.data.topicId, isActive: true, unit: { isActive: true, subject: { isActive: true } } }, select: { id: true } });
  if (!topic) redirect("/admin/learning?notice=invalid-topic");
  try {
    await prisma.$transaction(async (tx) => {
      const resource = await tx.learningResource.create({ data: { ...parsed.data, description: parsed.data.description || null, difficulty: parsed.data.difficulty || null } });
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "learning-resource.created", targetType: "learning-resource", targetId: resource.id, details: { title: resource.title, topicId: resource.topicId, kind: resource.kind } } });
    });
  } catch { redirect("/admin/learning?notice=resource-error"); }
  refreshCatalog(); redirect("/admin/learning?notice=resource-created");
}

export async function createTopicPrerequisite(form: FormData) {
  const admin = await requireAdmin();
  const topicId = learningRecordIdSchema.safeParse(form.get("topicId"));
  const prerequisiteId = learningRecordIdSchema.safeParse(form.get("prerequisiteId"));
  if (!topicId.success || !prerequisiteId.success || topicId.data === prerequisiteId.data) redirect("/admin/learning?notice=invalid-prerequisite");
  const [topic, prerequisite, edges] = await Promise.all([
    prisma.learningTopic.findFirst({ where: { id: topicId.data, isActive: true, unit: { isActive: true, subject: { isActive: true } } }, select: { id: true, unitId: true } }),
    prisma.learningTopic.findFirst({ where: { id: prerequisiteId.data, isActive: true, unit: { isActive: true, subject: { isActive: true } } }, select: { id: true, unitId: true } }),
    prisma.topicPrerequisite.findMany({ select: { topicId: true, prerequisiteId: true } }),
  ]);
  if (!topic || !prerequisite || topic.unitId !== prerequisite.unitId) redirect("/admin/learning?notice=invalid-prerequisite");
  const dependents = new Map<string, string[]>();
  for (const edge of edges) dependents.set(edge.prerequisiteId, [...(dependents.get(edge.prerequisiteId) ?? []), edge.topicId]);
  const pending = [topic.id]; const visited = new Set<string>();
  while (pending.length) {
    const current = pending.pop(); if (!current || visited.has(current)) continue;
    if (current === prerequisite.id) redirect("/admin/learning?notice=prerequisite-cycle");
    visited.add(current); pending.push(...(dependents.get(current) ?? []));
  }
  try {
    await prisma.$transaction(async (tx) => {
      await tx.topicPrerequisite.create({ data: { topicId: topic.id, prerequisiteId: prerequisite.id } });
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "topic-prerequisite.created", targetType: "learning-topic", targetId: topic.id, details: { prerequisiteId: prerequisite.id } } });
    });
  } catch { redirect("/admin/learning?notice=prerequisite-exists"); }
  refreshCatalog(); redirect("/admin/learning?notice=prerequisite-created");
}

export async function toggleLearningRecord(form: FormData) {
  const admin = await requireAdmin(); const type = value(form, "type");
  const recordId = learningRecordIdSchema.safeParse(form.get("recordId"));
  if (!recordId.success || !["unit", "topic", "resource"].includes(type)) redirect("/admin/learning?notice=invalid-record");
  try {
    await prisma.$transaction(async (tx) => {
      let active: boolean; const id = recordId.data;
      if (type === "unit") {
        const current = await tx.learningUnit.findUnique({ where: { id } }); if (!current) throw new Error("NOT_FOUND");
        active = !current.isActive; await tx.learningUnit.update({ where: { id }, data: { isActive: active } });
      } else if (type === "topic") {
        const current = await tx.learningTopic.findUnique({ where: { id } }); if (!current) throw new Error("NOT_FOUND");
        active = !current.isActive; await tx.learningTopic.update({ where: { id }, data: { isActive: active } });
      } else {
        const current = await tx.learningResource.findUnique({ where: { id } }); if (!current) throw new Error("NOT_FOUND");
        active = !current.isActive; await tx.learningResource.update({ where: { id }, data: { isActive: active } });
      }
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: `learning-${type}.${active ? "restored" : "archived"}`, targetType: `learning-${type}`, targetId: id, details: { isActive: active } } });
    });
  } catch { redirect("/admin/learning?notice=record-error"); }
  refreshCatalog(); redirect("/admin/learning?notice=status-updated");
}

export async function setTopicProgress(form: FormData) {
  const student = await requireStudent(); const topicId = learningRecordIdSchema.safeParse(form.get("topicId")); const status = form.get("status");
  if (!topicId.success || (status !== "in_progress" && status !== "completed")) redirect("/learn?notice=invalid-progress");
  const topic = await prisma.learningTopic.findFirst({ where: { id: topicId.data, isActive: true, unit: { isActive: true, subject: { isActive: true } } }, select: { id: true } });
  if (!topic) redirect("/learn?notice=topic-unavailable");
  const now = new Date();
  try {
    await prisma.learnerTopicProgress.upsert({ where: { userId_topicId: { userId: student.id, topicId: topic.id } }, create: { userId: student.id, topicId: topic.id, status, startedAt: now, completedAt: status === "completed" ? now : null }, update: { status, startedAt: now, completedAt: status === "completed" ? now : null } });
  } catch { redirect("/learn?notice=progress-error"); }
  revalidatePath("/learn"); revalidatePath("/dashboard"); redirect("/learn?notice=progress-saved");
}

export async function toggleResourceBookmark(form: FormData) {
  const student = await requireStudent(); const resourceId = learningRecordIdSchema.safeParse(form.get("resourceId"));
  if (!resourceId.success) redirect("/learn?notice=resource-unavailable");
  const resource = await prisma.learningResource.findFirst({ where: { id: resourceId.data, isActive: true, topic: { isActive: true, unit: { isActive: true, subject: { isActive: true } } } }, select: { id: true } });
  if (!resource) redirect("/learn?notice=resource-unavailable");
  try {
    const key = { userId_resourceId: { userId: student.id, resourceId: resource.id } };
    const existing = await prisma.resourceBookmark.findUnique({ where: key, select: { resourceId: true } });
    if (existing) await prisma.resourceBookmark.delete({ where: key }); else await prisma.resourceBookmark.create({ data: { userId: student.id, resourceId: resource.id } });
  } catch { redirect("/learn?notice=bookmark-error"); }
  revalidatePath("/learn"); redirect("/learn?notice=bookmark-updated");
}
