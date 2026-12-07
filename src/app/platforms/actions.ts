"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { connectionSchema } from "@/lib/platforms/schema";
import { syncPlatform } from "@/lib/platforms/adapters";

export async function connectPlatform(form: FormData) {
  const student = await requireStudent();
  const parsed = connectionSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) redirect("/platforms?notice=invalid-profile");
  try {
    await prisma.connectedPlatform.upsert({ where: { userId_platform: { userId: student.id, platform: parsed.data.platform } }, create: { userId: student.id, platform: parsed.data.platform, externalHandle: parsed.data.externalHandle, profileUrl: parsed.data.profileUrl, consentedAt: new Date() }, update: { externalHandle: parsed.data.externalHandle, profileUrl: parsed.data.profileUrl, consentedAt: new Date(), disconnectedAt: null } });
  } catch { redirect("/platforms?notice=save-failed"); }
  revalidatePath("/platforms"); redirect("/platforms?notice=profile-saved");
}

export async function disconnectPlatform(form: FormData) {
  const student = await requireStudent(); const id = form.get("connectionId");
  if (typeof id !== "string" || id.length > 191) redirect("/platforms?notice=invalid-profile");
  await prisma.connectedPlatform.updateMany({ where: { id, userId: student.id, disconnectedAt: null }, data: { disconnectedAt: new Date() } });
  revalidatePath("/platforms"); redirect("/platforms?notice=disconnected");
}

export async function requestPlatformSync(form: FormData) {
  const student = await requireStudent(); const id = form.get("connectionId");
  if (typeof id !== "string" || id.length > 191) redirect("/platforms?notice=invalid-profile");
  const connection = await prisma.connectedPlatform.findFirst({ where: { id, userId: student.id, disconnectedAt: null }, select: { id: true, platform: true } });
  if (!connection) redirect("/platforms?notice=profile-unavailable");
  const outcome = await syncPlatform(connection.platform);
  await prisma.platformSync.create({ data: { connectionId: connection.id, status: "UNAVAILABLE", finishedAt: new Date(), activityCount: 0, availableFields: outcome.availableFields, errorCode: outcome.errorCode, safeMessage: outcome.message } });
  revalidatePath("/platforms"); redirect("/platforms?notice=source-unavailable");
}
