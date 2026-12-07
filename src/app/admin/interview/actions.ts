"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { interviewQuestionIdSchema, interviewQuestionSchema } from "@/lib/interview-schema";

export async function createInterviewQuestion(form: FormData) {
  const admin = await requireAdmin();
  const parsed = interviewQuestionSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/interview?notice=invalid-question");
  const category = await prisma.interviewCategory.findFirst({ where: { id: parsed.data.categoryId, isActive: true }, select: { id: true } });
  if (!category) redirect("/admin/interview?notice=category-unavailable");
  const question = await prisma.$transaction(async (tx) => {
    const created = await tx.interviewQuestion.create({ data: {
      ...parsed.data,
      referenceAnswer: parsed.data.referenceAnswer || null,
      referenceUrl: parsed.data.referenceUrl || null,
      isPublished: false,
    } });
    await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "interview-question.created", targetType: "interview-question", targetId: created.id, details: { categoryId: created.categoryId, difficulty: created.difficulty } } });
    return created;
  });
  revalidatePath("/admin/interview"); revalidatePath("/interview");
  redirect(`/admin/interview?notice=question-created#question-${question.id}`);
}

export async function toggleInterviewQuestionPublication(form: FormData) {
  const admin = await requireAdmin();
  const questionId = interviewQuestionIdSchema.safeParse(form.get("questionId"));
  if (!questionId.success) redirect("/admin/interview?notice=question-unavailable");
  const question = await prisma.interviewQuestion.findUnique({ where: { id: questionId.data }, select: { id: true, categoryId: true, isPublished: true } });
  if (!question) redirect("/admin/interview?notice=question-unavailable");
  const isPublished = !question.isPublished;
  await prisma.$transaction(async (tx) => {
    await tx.interviewQuestion.update({ where: { id: question.id }, data: { isPublished } });
    await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: `interview-question.${isPublished ? "published" : "unpublished"}`, targetType: "interview-question", targetId: question.id, details: { isPublished } } });
  });
  revalidatePath("/admin/interview"); revalidatePath("/interview");
  redirect("/admin/interview?notice=publication-updated");
}
