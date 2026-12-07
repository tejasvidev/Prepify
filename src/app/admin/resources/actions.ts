"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { resourceReviewSchema } from "@/lib/resource-submission-schema";

export async function reviewResourceSubmission(form: FormData) {
  const admin = await requireAdmin();
  const parsed = resourceReviewSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/admin/resources?notice=review-invalid");
  let result: "saved" | "missing" | "duplicate" = "missing";
  try {
    result = await prisma.$transaction(async (tx) => {
      const submission = await tx.resourceSubmission.findFirst({
        where: { id: parsed.data.submissionId, status: "PENDING" },
        include: { topic: { select: { id: true, isActive: true, unit: { select: { isActive: true, subject: { select: { isActive: true } } } } } } },
      });
      if (!submission) return "missing";
      if (parsed.data.decision === "APPROVED") {
        if (!submission.topic.isActive || !submission.topic.unit.isActive || !submission.topic.unit.subject.isActive) return "missing";
        const duplicate = await tx.learningResource.findFirst({ where: { topicId: submission.topicId, url: submission.url, isActive: true }, select: { id: true } });
        if (duplicate) return "duplicate";
      }
      const updated = await tx.resourceSubmission.updateMany({ where: { id: submission.id, status: "PENDING" }, data: { status: parsed.data.decision } });
      if (updated.count !== 1) return "missing";
      const published = parsed.data.decision === "APPROVED" ? await tx.learningResource.create({ data: {
        topicId: submission.topicId, title: submission.title, description: submission.description, url: submission.url,
        kind: submission.kind, isActive: true, submissionId: submission.id,
      }, select: { id: true } }) : null;
      const review = await tx.resourceSubmissionReview.create({ data: {
        submissionId: submission.id, reviewerId: admin.id, decision: parsed.data.decision, reason: parsed.data.reason,
      }, select: { id: true } });
      await tx.auditLog.create({ data: {
        actorUserId: admin.id, actorSource: "admin-ui", action: `resource.submission.${parsed.data.decision.toLowerCase()}`,
        targetType: "resource-submission", targetId: submission.id,
        details: { decision: parsed.data.decision, reason: parsed.data.reason, publishedResourceId: published?.id ?? null },
      } });
      await tx.userNotification.create({ data: {
        userId: submission.studentId, type: "RESOURCE_SUBMISSION_REVIEWED",
        title: parsed.data.decision === "APPROVED" ? "Your resource was approved" : parsed.data.decision === "REJECTED" ? "Your resource was not approved" : "Your resource needs changes",
        body: parsed.data.reason.slice(0, 1000), href: "/learn#resource-submissions", dedupeKey: `resource-review:${review.id}`,
      } });
      return "saved";
    });
  } catch {
    redirect("/admin/resources?notice=review-save-failed");
  }
  if (result === "duplicate") redirect("/admin/resources?notice=review-duplicate");
  if (result === "missing") redirect("/admin/resources?notice=review-unavailable");
  revalidatePath("/admin/resources");
  revalidatePath("/admin/audit");
  revalidatePath("/learn");
  revalidatePath("/roadmap");
  revalidatePath("/dashboard");
  redirect("/admin/resources?notice=review-saved");
}
