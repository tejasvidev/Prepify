"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStudent } from "@/lib/auth-guards";
import { assessmentIdSchema } from "@/lib/assessment-schema";
import { assessmentItemSnapshotSchema } from "@/lib/assessment-snapshot";
import { prisma } from "@/lib/db/prisma";

const answerSchema = z.object({
  attemptId: assessmentIdSchema,
  questionId: assessmentIdSchema,
  selectedOption: z.coerce.number().int().min(0).max(3),
});

export async function startAssessment(form: FormData) {
  const student = await requireStudent();
  const assessmentId = assessmentIdSchema.safeParse(form.get("assessmentId"));
  if (!assessmentId.success) redirect("/assessments?notice=assessment-unavailable");
  const assessment = await prisma.assessment.findFirst({
    where: { id: assessmentId.data, isPublished: true },
    include: {
      learningTopic: { include: { unit: { include: { subject: { select: { name: true } } } } } },
      questions: {
        where: { isActive: true }, orderBy: { sortOrder: "asc" },
        include: {
          aptitudeTopic: { include: { category: { select: { name: true, isActive: true } } } },
          learningTopic: {
            include: {
              unit: {
                include: { subject: { select: { name: true, isActive: true } } },
              },
            },
          },
        },
      },
    },
  });
  if (!assessment) redirect("/assessments?notice=assessment-unavailable");
  const filtered = assessment.questions.filter((question) =>
    question.aptitudeTopic?.isActive !== false && question.aptitudeTopic?.category.isActive !== false &&
    question.learningTopic?.isActive !== false && question.learningTopic?.unit.isActive !== false && question.learningTopic?.unit.subject.isActive !== false &&
    (!assessment.difficultyFilter || question.difficulty === assessment.difficultyFilter),
  );
  const chosen = filtered.slice(0, assessment.questionLimit ?? filtered.length);
  if (chosen.length === 0) redirect("/assessments?notice=assessment-empty");
  const startedAt = new Date();
  const expiresAt = assessment.durationMinutes ? new Date(startedAt.getTime() + assessment.durationMinutes * 60_000) : null;
  const attempt = await prisma.$transaction(async (tx) => {
    const created = await tx.assessmentAttempt.create({ data: {
      userId: student.id, assessmentId: assessment.id, assessmentVersion: assessment.contentVersion,
      startedAt, expiresAt, totalCount: chosen.length,
    } });
    await tx.assessmentAttemptItem.createMany({ data: chosen.map((question) => ({
      attemptId: created.id, questionId: question.id,
      snapshot: {
        questionId: question.id, version: question.version, prompt: question.prompt,
        options: question.options, correctOption: question.correctOption, explanation: question.explanation,
        aptitudeTopicId: question.aptitudeTopicId, aptitudeTopicName: question.aptitudeTopic?.name ?? null,
        aptitudeCategoryName: question.aptitudeTopic?.category.name ?? null,
        learningTopicName: (question.learningTopic ?? assessment.learningTopic)?.title ?? null,
        learningSubjectName: (question.learningTopic ?? assessment.learningTopic)?.unit.subject.name ?? null,
        difficulty: question.difficulty,
      },
    })) });
    return created;
  });
  redirect(`/assessments/attempt/${attempt.id}`);
}

async function finalizeAttempt(attemptId: string, userId: string, expiredOnly = false) {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.assessmentAttempt.updateMany({
      where: { id: attemptId, userId, status: "IN_PROGRESS" },
      data: { status: "IN_PROGRESS" },
    });
    if (locked.count !== 1) return "already-finished" as const;
    const attempt = await tx.assessmentAttempt.findFirst({ where: { id: attemptId, userId }, include: { items: true } });
    if (!attempt) return "not-found" as const;
    const now = new Date();
    if (expiredOnly && (!attempt.expiresAt || attempt.expiresAt > now)) return "not-expired" as const;
    if (attempt.items.length !== attempt.totalCount) throw new Error("Attempt items do not match the recorded total.");
    const snapshots = attempt.items.map((item) => assessmentItemSnapshotSchema.safeParse(item.snapshot));
    if (snapshots.some((snapshot) => !snapshot.success)) throw new Error("Invalid attempt snapshot.");
    const correctCount = attempt.items.reduce((count, item, index) => {
      const snapshot = snapshots[index];
      return snapshot?.success && item.selectedOption === snapshot.data.correctOption ? count + 1 : count;
    }, 0);
    const submittedAt = attempt.expiresAt && attempt.expiresAt < now ? attempt.expiresAt : now;
    const updated = await tx.assessmentAttempt.updateMany({ where: { id: attempt.id, userId, status: "IN_PROGRESS" }, data: {
      status: "SUBMITTED", submittedAt, correctCount,
      score: Math.round((correctCount / attempt.totalCount) * 100),
      elapsedSeconds: Math.max(0, Math.floor((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000)),
    } });
    return updated.count === 1 ? "submitted" as const : "already-finished" as const;
  });
}

export async function saveAssessmentAnswer(form: FormData) {
  const student = await requireStudent();
  const parsed = answerSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/assessments?notice=invalid-answer");
  const { attemptId, questionId, selectedOption } = parsed.data;
  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.assessmentAttempt.updateMany({ where: { id: attemptId, userId: student.id, status: "IN_PROGRESS" }, data: { status: "IN_PROGRESS" } });
    if (locked.count !== 1) return "closed" as const;
    const attempt = await tx.assessmentAttempt.findFirst({ where: { id: attemptId, userId: student.id }, select: { expiresAt: true } });
    if (!attempt) return "closed" as const;
    if (attempt.expiresAt && attempt.expiresAt <= new Date()) return "expired" as const;
    const saved = await tx.assessmentAttemptItem.updateMany({ where: { attemptId, questionId }, data: { selectedOption } });
    return saved.count === 1 ? "saved" as const : "missing-question" as const;
  });
  if (outcome === "expired") {
    await finalizeAttempt(attemptId, student.id, true);
    revalidatePath(`/assessments/results/${attemptId}`);
    redirect(`/assessments/results/${attemptId}?notice=time-expired`);
  }
  if (outcome === "closed") redirect(`/assessments/results/${attemptId}`);
  if (outcome === "missing-question") redirect(`/assessments/attempt/${attemptId}?notice=question-unavailable`);
  revalidatePath(`/assessments/attempt/${attemptId}`);
  redirect(`/assessments/attempt/${attemptId}?notice=answer-saved`);
}

export async function submitAssessmentAttempt(form: FormData) {
  const student = await requireStudent();
  const attemptId = assessmentIdSchema.safeParse(form.get("attemptId"));
  if (!attemptId.success) redirect("/assessments?notice=attempt-unavailable");
  const outcome = await finalizeAttempt(attemptId.data, student.id);
  if (outcome === "not-found") redirect("/assessments?notice=attempt-unavailable");
  if (outcome === "already-finished") redirect(`/assessments/results/${attemptId.data}`);
  revalidatePath("/assessments"); revalidatePath("/dashboard");
  redirect(`/assessments/results/${attemptId.data}`);
}
