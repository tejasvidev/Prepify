"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { inspectResumeFile, MAX_RESUME_SIZE_BYTES, safeOriginalFilename } from "@/lib/resume-file-validation";
import { resumeMetadataSchema, resumeUploadSchema, resumeVersionIdSchema } from "@/lib/resume-schema";
import { deletePrivateResume, writePrivateResume } from "@/lib/resume-storage";

function textField(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export async function uploadResumeVersion(form: FormData) {
  const student = await requireStudent();
  const parsed = resumeUploadSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/resumes?notice=invalid-metadata");
  const candidate = form.get("file");
  if (!(candidate instanceof File) || candidate.size === 0) redirect("/resumes?notice=file-required");
  if (candidate.size > MAX_RESUME_SIZE_BYTES) redirect("/resumes?notice=file-too-large");
  const filename = safeOriginalFilename(candidate.name);
  const bytes = new Uint8Array(await candidate.arrayBuffer());
  const fileType = inspectResumeFile(filename, bytes);
  if (!fileType) redirect("/resumes?notice=unsupported-file");
  const storageKey = randomUUID();
  try {
    await writePrivateResume(storageKey, bytes);
  } catch {
    redirect("/resumes?notice=storage-error");
  }

  let resumeId: string;
  try {
    resumeId = await prisma.$transaction(async (tx) => {
      let resume: { id: string };
      if (parsed.data.resumeId) {
        const existingResume = await tx.resume.findFirst({ where: { id: parsed.data.resumeId, userId: student.id }, select: { id: true } });
        if (!existingResume) throw new Error("RESUME_NOT_FOUND");
        resume = existingResume;
        await tx.resume.update({ where: { id: resume.id }, data: { label: parsed.data.label, targetRole: parsed.data.targetRole || null, updatedAt: new Date() } });
      } else {
        resume = await tx.resume.create({ data: { userId: student.id, label: parsed.data.label, targetRole: parsed.data.targetRole || null }, select: { id: true } });
      }
      const latest = await tx.resumeVersion.aggregate({ where: { resumeId: resume.id }, _max: { versionNumber: true } });
      const versionNumber = (latest._max.versionNumber ?? 0) + 1;
      await tx.resumeVersion.create({ data: {
        resumeId: resume.id, versionNumber, originalFilename: filename, storageKey,
        mimeType: fileType.mimeType, sizeBytes: bytes.byteLength,
        sha256: createHash("sha256").update(bytes).digest("hex"), notes: parsed.data.notes || null,
      } });
      await tx.auditLog.create({ data: { actorUserId: student.id, actorSource: "student-ui", action: "resume.version.uploaded", targetType: "resume", targetId: resume.id, details: { versionNumber, mimeType: fileType.mimeType, sizeBytes: bytes.byteLength } } });
      return resume.id;
    });
  } catch {
    try { await deletePrivateResume(storageKey); } catch { /* No database row points to this private file. */ }
    redirect("/resumes?notice=upload-failed");
  }
  revalidatePath("/resumes"); revalidatePath("/dashboard");
  redirect(`/resumes?notice=upload-complete#resume-${resumeId}`);
}

export async function updateResumeMetadata(form: FormData) {
  const student = await requireStudent();
  const parsed = resumeMetadataSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/resumes?notice=invalid-metadata");
  const resume = await prisma.resume.findFirst({ where: { id: parsed.data.resumeId, userId: student.id }, select: { id: true } });
  if (!resume) redirect("/resumes?notice=resume-unavailable");
  await prisma.$transaction(async (tx) => {
    await tx.resume.update({ where: { id: resume.id }, data: { label: parsed.data.label, targetRole: parsed.data.targetRole || null } });
    await tx.auditLog.create({ data: { actorUserId: student.id, actorSource: "student-ui", action: "resume.metadata.updated", targetType: "resume", targetId: resume.id, details: { label: parsed.data.label, targetRole: parsed.data.targetRole || null } } });
  });
  revalidatePath("/resumes");
  redirect(`/resumes?notice=metadata-updated#resume-${resume.id}`);
}

export async function deleteResumeVersion(form: FormData) {
  const student = await requireStudent();
  const versionId = resumeVersionIdSchema.safeParse(textField(form, "versionId"));
  if (!versionId.success) redirect("/resumes?notice=resume-unavailable");
  const version = await prisma.resumeVersion.findFirst({ where: { id: versionId.data, resume: { userId: student.id } }, select: { id: true, resumeId: true, storageKey: true, versionNumber: true } });
  if (!version) redirect("/resumes?notice=resume-unavailable");
  await prisma.$transaction(async (tx) => {
    await tx.resumeVersion.delete({ where: { id: version.id } });
    const remaining = await tx.resumeVersion.count({ where: { resumeId: version.resumeId } });
    if (remaining === 0) await tx.resume.deleteMany({ where: { id: version.resumeId, userId: student.id } });
    await tx.auditLog.create({ data: { actorUserId: student.id, actorSource: "student-ui", action: "resume.version.deleted", targetType: "resume", targetId: version.resumeId, details: { versionNumber: version.versionNumber } } });
  });
  try { await deletePrivateResume(version.storageKey); } catch { console.error("Could not remove the private resume file after its metadata was deleted."); }
  revalidatePath("/resumes"); revalidatePath("/dashboard");
  redirect("/resumes?notice=version-deleted");
}
