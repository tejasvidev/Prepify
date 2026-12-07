"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireStudent } from "@/lib/auth-guards";
import { parseStudentProfile } from "@/lib/student-profile-schema";

export type OnboardingActionState = {
  errors?: Partial<
    Record<"institution" | "discipline" | "graduationYear" | "placementGoal", string>
  >;
  formError?: string;
};

export async function saveStudentProfile(
  _previousState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const user = await requireStudent();
  const result = parseStudentProfile(formData);

  if (!result.success) {
    return { errors: result.errors };
  }

  const { institution, discipline, graduationYear, placementGoal } = result.data;
  const completedAt = new Date();

  try {
    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        institution,
        discipline,
        graduationYear,
        placementGoal,
        onboardingCompletedAt: completedAt,
      },
      update: {
        institution,
        discipline,
        graduationYear,
        placementGoal,
        onboardingCompletedAt: completedAt,
      },
    });
  } catch {
    return { formError: "We could not save your profile. Please try again." };
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
