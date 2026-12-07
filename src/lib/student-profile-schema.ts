import { z } from "zod";

const placementGoalValues = [
  "SERVICE_BASED_SDE",
  "PRODUCT_BASED_SDE",
  "CORE_ANALYST",
] as const;

export const placementGoals = [
  { value: placementGoalValues[0], label: "Service-based SDE" },
  { value: placementGoalValues[1], label: "Product-based SDE" },
  { value: placementGoalValues[2], label: "Core / Analyst" },
] as const;

export type PlacementGoal = (typeof placementGoalValues)[number];

export type StudentProfileValues = {
  institution: string;
  discipline: string;
  graduationYear: number;
  placementGoal: PlacementGoal;
};

export type StudentProfileFieldErrors = Partial<
  Record<keyof StudentProfileValues, string>
>;

export type StudentProfileParseResult =
  | { success: true; data: StudentProfileValues }
  | { success: false; errors: StudentProfileFieldErrors };

const studentProfileSchema = z.object({
  institution: z
    .string()
    .trim()
    .min(2, "Enter an institution name between 2 and 255 characters.")
    .max(255, "Enter an institution name between 2 and 255 characters."),
  discipline: z
    .string()
    .trim()
    .min(2, "Enter a discipline between 2 and 255 characters.")
    .max(255, "Enter a discipline between 2 and 255 characters."),
  graduationYear: z
    .string()
    .regex(/^\d{4}$/, "Enter a valid four-digit graduation year.")
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(1950, "Enter a graduation year from 1950 onward.")
        .max(
          new Date().getFullYear() + 10,
          `Enter a graduation year through ${new Date().getFullYear() + 10}.`,
        ),
    ),
  placementGoal: z.enum(placementGoalValues, {
    error: "Choose one of the listed placement goals.",
  }),
});

export function parseStudentProfile(
  formData: FormData,
): StudentProfileParseResult {
  const parsed = studentProfileSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );

  if (!parsed.success) {
    const errors: StudentProfileFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (
        (field === "institution" ||
          field === "discipline" ||
          field === "graduationYear" ||
          field === "placementGoal") &&
        !errors[field]
      ) {
        errors[field] = issue.message;
      }
    }
    return { success: false, errors };
  }

  return { success: true, data: parsed.data };
}

export function isStudentProfileComplete(profile: {
  institution: string | null;
  discipline: string | null;
  graduationYear: number | null;
  placementGoal: string | null;
  onboardingCompletedAt: Date | null;
} | null): boolean {
  return Boolean(
    profile?.institution &&
      profile.discipline &&
      profile.graduationYear &&
      profile.placementGoal &&
      profile.onboardingCompletedAt,
  );
}
