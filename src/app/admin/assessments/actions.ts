"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { assessmentIdSchema, assessmentQuestionSchema, assessmentSchema } from "@/lib/assessment-schema";

function field(form: FormData, key: string) {
  const item = form.get(key);
  return typeof item === "string" ? item : "";
}

export async function createAssessment(form: FormData) {
  const admin = await requireAdmin();
  const parsed = assessmentSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/assessments?notice=invalid-assessment");
  const data = parsed.data;
  if (data.kind === "QUIZ" && !data.learningTopicId) redirect("/admin/assessments?notice=quiz-needs-topic");
  if (data.kind !== "QUIZ" && data.learningTopicId) redirect("/admin/assessments?notice=unexpected-topic");
  if (data.learningTopicId) {
    const topic = await prisma.learningTopic.findFirst({ where: { id: data.learningTopicId, isActive: true, unit: { isActive: true, subject: { isActive: true } } }, select: { id: true } });
    if (!topic) redirect("/admin/assessments?notice=topic-unavailable");
  }
  const assessment = await prisma.$transaction(async (tx) => {
    const created = await tx.assessment.create({ data: {
      title: data.title, description: data.description || null, instructions: data.instructions || null,
      kind: data.kind, learningTopicId: data.learningTopicId || null,
      durationMinutes: data.durationMinutes === "" ? null : data.durationMinutes ?? null,
      questionLimit: data.questionLimit === "" ? null : data.questionLimit ?? null,
      difficultyFilter: data.difficultyFilter === "any" ? null : data.difficultyFilter,
    } });
    await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "assessment.created", targetType: "assessment", targetId: created.id, details: { kind: created.kind, title: created.title } } });
    return created;
  });
  revalidatePath("/admin/assessments"); revalidatePath("/assessments");
  redirect(`/admin/assessments?notice=assessment-created#assessment-${assessment.id}`);
}

export async function createAssessmentQuestion(form: FormData) {
  const admin = await requireAdmin();
  const parsed = assessmentQuestionSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/assessments?notice=invalid-question");
  const data = parsed.data;
  const assessment = await prisma.assessment.findUnique({ where: { id: data.assessmentId }, select: { id: true, kind: true, isPublished: true, learningTopicId: true } });
  if (!assessment || assessment.isPublished) redirect("/admin/assessments?notice=assessment-locked");
  let aptitudeTopicId: string | null = null;
  let learningTopicId: string | null = null;
  if (assessment.kind === "APTITUDE") {
    if (!data.aptitudeTopicId || data.learningTopicId || !(await prisma.aptitudeTopic.findFirst({ where: { id: data.aptitudeTopicId, isActive: true, category: { isActive: true } }, select: { id: true } }))) redirect("/admin/assessments?notice=aptitude-topic-required");
    aptitudeTopicId = data.aptitudeTopicId;
  } else if (assessment.kind === "QUIZ") {
    if (data.aptitudeTopicId || !assessment.learningTopicId) redirect("/admin/assessments?notice=unexpected-aptitude-topic");
    learningTopicId = assessment.learningTopicId;
  } else {
    if (Boolean(data.aptitudeTopicId) === Boolean(data.learningTopicId)) redirect("/admin/assessments?notice=mock-topic-required");
    if (data.aptitudeTopicId) {
      if (!(await prisma.aptitudeTopic.findFirst({ where: { id: data.aptitudeTopicId, isActive: true, category: { isActive: true } }, select: { id: true } }))) redirect("/admin/assessments?notice=aptitude-topic-required");
      aptitudeTopicId = data.aptitudeTopicId;
    }
    if (data.learningTopicId) {
      if (!(await prisma.learningTopic.findFirst({ where: { id: data.learningTopicId, isActive: true, unit: { isActive: true, subject: { isActive: true } } }, select: { id: true } }))) redirect("/admin/assessments?notice=topic-unavailable");
      learningTopicId = data.learningTopicId;
    }
  }
  const options = [data.optionA, data.optionB, data.optionC, data.optionD];
  await prisma.$transaction(async (tx) => {
    const highest = await tx.assessmentQuestion.aggregate({ where: { assessmentId: assessment.id }, _max: { sortOrder: true } });
    const question = await tx.assessmentQuestion.create({ data: {
      assessmentId: assessment.id, aptitudeTopicId, learningTopicId,
      prompt: data.prompt, options, correctOption: data.correctOption,
      explanation: data.explanation || null, difficulty: data.difficulty,
      sortOrder: (highest._max.sortOrder ?? 0) + 1,
    } });
    await tx.assessment.update({ where: { id: assessment.id }, data: { contentVersion: { increment: 1 } } });
    await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "assessment-question.created", targetType: "assessment-question", targetId: question.id, details: { assessmentId: assessment.id, difficulty: question.difficulty } } });
  });
  revalidatePath("/admin/assessments"); revalidatePath("/assessments");
  redirect("/admin/assessments?notice=question-created");
}

export async function toggleAssessmentPublication(form: FormData) {
  const admin = await requireAdmin();
  const parsed = assessmentIdSchema.safeParse(field(form, "assessmentId"));
  if (!parsed.success) redirect("/admin/assessments?notice=assessment-unavailable");
  const assessment = await prisma.assessment.findUnique({ where: { id: parsed.data }, include: { _count: { select: { questions: true } } } });
  if (!assessment) redirect("/admin/assessments?notice=assessment-unavailable");
  const publish = !assessment.isPublished;
  if (publish && assessment._count.questions === 0) redirect("/admin/assessments?notice=assessment-empty");
  await prisma.$transaction(async (tx) => {
    await tx.assessment.update({ where: { id: assessment.id }, data: { isPublished: publish } });
    await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: `assessment.${publish ? "published" : "unpublished"}`, targetType: "assessment", targetId: assessment.id, details: { contentVersion: assessment.contentVersion } } });
  });
  revalidatePath("/admin/assessments"); revalidatePath("/assessments");
  redirect("/admin/assessments?notice=publication-updated");
}
