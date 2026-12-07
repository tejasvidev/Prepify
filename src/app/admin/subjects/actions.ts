"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth-guards";
import { subjectFormSchema, subjectIdSchema, subjectSlug } from "@/lib/admin/subject-schema";

export type SubjectActionState = {
  fieldErrors?: Partial<Record<"name" | "description" | "sortOrder", string>>;
  formError?: string;
  successMessage?: string;
};

function parseSubjectForm(formData: FormData) {
  const parsed = subjectFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (parsed.success) return { success: true as const, data: parsed.data };

  const fieldErrors: SubjectActionState["fieldErrors"] = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (
      (field === "name" || field === "description" || field === "sortOrder") &&
      !fieldErrors[field]
    ) {
      fieldErrors[field] = issue.message;
    }
  }
  return { success: false as const, errors: fieldErrors };
}

export async function createSubject(
  _previousState: SubjectActionState,
  formData: FormData,
): Promise<SubjectActionState> {
  const user = await requireAdmin();
  const parsed = parseSubjectForm(formData);
  if (!parsed.success) return { fieldErrors: parsed.errors };

  const slug = subjectSlug(parsed.data.name);
  try {
    await prisma.$transaction(async (tx) => {
      const subject = await tx.subject.create({
        data: { ...parsed.data, slug },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          actorSource: "admin-ui",
          action: "subject.created",
          targetType: "subject",
          targetId: subject.id,
          details: { name: subject.name, slug: subject.slug },
        },
      });
    });
  } catch {
    return { formError: "Could not create the subject. Check for a duplicate name or slug." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/audit");
  return { successMessage: "Subject created." };
}

export async function updateSubject(
  _previousState: SubjectActionState,
  formData: FormData,
): Promise<SubjectActionState> {
  const user = await requireAdmin();
  const parsed = parseSubjectForm(formData);
  const subjectId = subjectIdSchema.safeParse(formData.get("subjectId"));
  if (!parsed.success) return { fieldErrors: parsed.errors };
  if (!subjectId.success) return { formError: "This subject could not be identified." };

  const slug = subjectSlug(parsed.data.name);
  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.subject.findUnique({ where: { id: subjectId.data } });
      if (!current) throw new Error("SUBJECT_NOT_FOUND");

      const updated = await tx.subject.update({
        where: { id: current.id },
        data: { ...parsed.data, slug },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          actorSource: "admin-ui",
          action: "subject.updated",
          targetType: "subject",
          targetId: updated.id,
          details: {
            before: { name: current.name, slug: current.slug, description: current.description, sortOrder: current.sortOrder },
            after: { name: updated.name, slug: updated.slug, description: updated.description, sortOrder: updated.sortOrder },
          },
        },
      });
    });
  } catch {
    return { formError: "Could not update this subject. Check for a duplicate name or slug." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/audit");
  return { successMessage: "Subject changes saved." };
}

export async function toggleSubjectArchive(
  _previousState: SubjectActionState,
  formData: FormData,
): Promise<SubjectActionState> {
  const user = await requireAdmin();
  const subjectId = subjectIdSchema.safeParse(formData.get("subjectId"));
  if (!subjectId.success) return { formError: "This subject could not be identified." };

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.subject.findUnique({ where: { id: subjectId.data } });
      if (!current) throw new Error("SUBJECT_NOT_FOUND");

      const updated = await tx.subject.update({
        where: { id: current.id },
        data: { isActive: !current.isActive },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          actorSource: "admin-ui",
          action: updated.isActive ? "subject.restored" : "subject.archived",
          targetType: "subject",
          targetId: updated.id,
          details: { name: updated.name, isActive: updated.isActive },
        },
      });
    });
  } catch {
    return { formError: "Could not change this subject's status. Please try again." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/audit");
  return { successMessage: "Subject status updated." };
}
