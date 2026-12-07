"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";

export async function markNotificationRead(formData: FormData) {
  const student = await requireStudent();
  const id = formData.get("notificationId");
  if (typeof id !== "string" || id.length < 1 || id.length > 191) redirect("/dashboard?notice=notification-unavailable");
  await prisma.userNotification.updateMany({ where: { id, userId: student.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
