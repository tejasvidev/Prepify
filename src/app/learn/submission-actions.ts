"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { resourceSubmissionIdSchema, resourceSubmissionSchema } from "@/lib/resource-submission-schema";

function value(form: FormData, key: string) {
  const field = form.get(key);
  return typeof field === "string" ? field : "";
}

async function activeTopic(topicId: string) {
  return prisma.learningTopic.findFirst({
    where: { id: topicId, isActive: true, unit: { isActive: true, subject: { isActive: true } } },
    select: { id: true },
  });
}

export async function createResourceSubmission(form: FormData) {
  const student = await requireStudent();
  const parsed = resourceSubmissionSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/learn?notice=submission-invalid#resource-submissions");
  if (!await activeTopic(parsed.data.topicId)) redirect("/learn?notice=submission-topic-unavailable#resource-submissions");
  const duplicate = await prisma.learningResource.findFirst({ where: { topicId: parsed.data.topicId, url: parsed.data.url, isActive: true }, select: { id: true } });
  if (duplicate) redirect("/learn?notice=submission-duplicate#resource-submissions");
  const pendingDuplicate = await prisma.resourceSubmission.findFirst({ where: { topicId: parsed.data.topicId, url: parsed.data.url, status: { in: ["PENDING", "CHANGES_REQUESTED"] } }, select: { id: true } });
  if (pendingDuplicate) redirect("/learn?notice=submission-duplicate#resource-submissions");
  let submission: { id: string };
  try {
    submission = await prisma.$transaction(async (tx) => {
      const created = await tx.resourceSubmission.create({ data: {
        studentId: student.id, topicId: parsed.data.topicId, title: parsed.data.title,
        description: parsed.data.description || null, url: parsed.data.url, kind: parsed.data.kind,
      }, select: { id: true } });
      await tx.auditLog.create({ data: { actorUserId: student.id, actorSource: "student-ui", action: "resource.submission.created", targetType: "resource-submission", targetId: created.id, details: { topicId: parsed.data.topicId, kind: parsed.data.kind } } });
      return created;
    });
  } catch {
    redirect("/learn?notice=submission-save-failed#resource-submissions");
  }
  revalidatePath("/learn");
  revalidatePath("/admin/resources");
  redirect(`/learn?notice=submission-created#submission-${submission.id}`);
}

export async function updateResourceSubmission(form: FormData) {
  const student = await requireStudent();
  const submissionId = resourceSubmissionIdSchema.safeParse(value(form, "submissionId"));
  const parsed = resourceSubmissionSchema.safeParse(Object.fromEntries(form.entries()));
  if (!submissionId.success || !parsed.success) redirect("/learn?notice=submission-invalid#resource-submissions");
  if (!await activeTopic(parsed.data.topicId)) redirect("/learn?notice=submission-topic-unavailable#resource-submissions");
  const submission = await prisma.resourceSubmission.findFirst({ where: { id: submissionId.data, studentId: student.id, status: { in: ["PENDING", "CHANGES_REQUESTED"] } }, select: { id: true } });
  if (!submission) redirect("/learn?notice=submission-not-editable#resource-submissions");
  const duplicate = await prisma.learningResource.findFirst({ where: { topicId: parsed.data.topicId, url: parsed.data.url, isActive: true }, select: { id: true } });
  if (duplicate) redirect("/learn?notice=submission-duplicate#resource-submissions");
  const pendingDuplicate = await prisma.resourceSubmission.findFirst({ where: { id: { not: submission.id }, topicId: parsed.data.topicId, url: parsed.data.url, status: { in: ["PENDING", "CHANGES_REQUESTED"] } }, select: { id: true } });
  if (pendingDuplicate) redirect("/learn?notice=submission-duplicate#resource-submissions");
  let changed = false;
  try {
    changed = await prisma.$transaction(async (tx) => {
      const updated = await tx.resourceSubmission.updateMany({
        where: { id: submission.id, studentId: student.id, status: { in: ["PENDING", "CHANGES_REQUESTED"] } },
        data: { topicId: parsed.data.topicId, title: parsed.data.title, description: parsed.data.description || null, url: parsed.data.url, kind: parsed.data.kind, status: "PENDING" },
      });
      if (updated.count !== 1) return false;
      await tx.auditLog.create({ data: { actorUserId: student.id, actorSource: "student-ui", action: "resource.submission.updated", targetType: "resource-submission", targetId: submission.id, details: { topicId: parsed.data.topicId, kind: parsed.data.kind, resubmitted: true } } });
      return true;
    });
  } catch {
    redirect("/learn?notice=submission-save-failed#resource-submissions");
  }
  if (!changed) redirect("/learn?notice=submission-not-editable#resource-submissions");
  revalidatePath("/learn");
  revalidatePath("/admin/resources");
  redirect(`/learn?notice=submission-updated#submission-${submission.id}`);
}

export async function withdrawResourceSubmission(form: FormData) {
  const student = await requireStudent();
  const submissionId = resourceSubmissionIdSchema.safeParse(value(form, "submissionId"));
  if (!submissionId.success) redirect("/learn?notice=submission-not-editable#resource-submissions");
  const changed = await prisma.$transaction(async (tx) => {
    const updated = await tx.resourceSubmission.updateMany({ where: { id: submissionId.data, studentId: student.id, status: { in: ["PENDING", "CHANGES_REQUESTED"] } }, data: { status: "WITHDRAWN" } });
    if (updated.count !== 1) return false;
    await tx.auditLog.create({ data: { actorUserId: student.id, actorSource: "student-ui", action: "resource.submission.withdrawn", targetType: "resource-submission", targetId: submissionId.data } });
    return true;
  });
  if (!changed) redirect("/learn?notice=submission-not-editable#resource-submissions");
  revalidatePath("/learn");
  revalidatePath("/admin/resources");
  redirect("/learn?notice=submission-withdrawn#resource-submissions");
}
