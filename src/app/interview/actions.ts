"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { interviewPreparationStatusSchema, interviewQuestionIdSchema } from "@/lib/interview-schema";
import { prisma } from "@/lib/db/prisma";

export async function setInterviewPreparationStatus(form: FormData) {
  const student = await requireStudent();
  const questionId = interviewQuestionIdSchema.safeParse(form.get("questionId"));
  const status = interviewPreparationStatusSchema.safeParse(form.get("status"));
  if (!questionId.success || !status.success) redirect("/interview?notice=invalid-status");
  const question = await prisma.interviewQuestion.findFirst({ where: { id: questionId.data, isPublished: true, category: { isActive: true } }, select: { id: true } });
  if (!question) redirect("/interview?notice=question-unavailable");
  await prisma.interviewQuestionProgress.upsert({
    where: { userId_questionId: { userId: student.id, questionId: question.id } },
    create: { userId: student.id, questionId: question.id, status: status.data },
    update: { status: status.data },
  });
  revalidatePath("/interview"); revalidatePath("/dashboard");
  redirect("/interview?notice=status-saved");
}

export async function toggleInterviewBookmark(form: FormData) {
  const student = await requireStudent();
  const questionId = interviewQuestionIdSchema.safeParse(form.get("questionId"));
  if (!questionId.success) redirect("/interview?notice=question-unavailable");
  const question = await prisma.interviewQuestion.findFirst({ where: { id: questionId.data, isPublished: true, category: { isActive: true } }, select: { id: true } });
  if (!question) redirect("/interview?notice=question-unavailable");
  const key = { userId_questionId: { userId: student.id, questionId: question.id } };
  const existing = await prisma.interviewQuestionBookmark.findUnique({ where: key, select: { questionId: true } });
  if (existing) await prisma.interviewQuestionBookmark.delete({ where: key });
  else await prisma.interviewQuestionBookmark.create({ data: { userId: student.id, questionId: question.id } });
  revalidatePath("/interview");
  redirect("/interview?notice=bookmark-updated");
}
