"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth-guards";

export type RoleActionState = { formError?: string; successMessage?: string };

const userIdSchema = z.string().trim().min(1).max(191);

export async function promoteStudentToAdmin(
  _previousState: RoleActionState,
  formData: FormData,
): Promise<RoleActionState> {
  const actor = await requireAdmin();
  const parsedId = userIdSchema.safeParse(formData.get("userId"));
  if (!parsedId.success) return { formError: "Select a valid account." };
  if (parsedId.data === actor.id) {
    return { formError: "You cannot change your own role." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.user.updateMany({
        where: { id: parsedId.data, role: "student" },
        data: { role: "admin" },
      });
      if (changed.count !== 1) throw new Error("ROLE_NOT_CHANGED");

      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          actorSource: "admin-ui",
          action: "role.promoted",
          targetUserId: parsedId.data,
          targetType: "user",
          targetId: parsedId.data,
          details: { previousRole: "student", newRole: "admin" },
        },
      });
    });
  } catch {
    return { formError: "This account could not be promoted. It may already have administrator access." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/audit");
  return { successMessage: "Administrator role assigned and recorded." };
}
