import Link from "next/link";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { isStudentProfileComplete } from "@/lib/student-profile-schema";
import { StudentProfileForm } from "@/components/student-profile-form";

export const instant = false;

export default async function OnboardingPage() {
  const user = await requireStudent();
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
  });
  const isComplete = isStudentProfileComplete(profile);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
        <Link href="/" className="text-xl font-bold tracking-tight">prepify</Link>
        {isComplete && (
          <Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)] hover:underline">
            Back to dashboard
          </Link>
        )}
      </header>
      <section className="py-12 sm:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">
          {isComplete ? "Your profile" : "Getting started"}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          {isComplete ? "Update your profile" : "Complete your student profile"}
        </h1>
        <p className="mb-8 mt-3 max-w-2xl leading-7 text-[var(--muted)]">
          Add your academic details and choose a placement tier. Your goal helps
          Prepify organize future recommendations; it is a configurable reference
          profile, not a hiring guarantee.
        </p>
        <div className="rounded-[24px] border border-[var(--border)] bg-white p-6 shadow-sm sm:p-8">
          <StudentProfileForm
            initialValues={
              profile
                ? {
                    institution: profile.institution ?? "",
                    discipline: profile.discipline ?? "",
                    graduationYear: profile.graduationYear,
                    placementGoal: profile.placementGoal,
                  }
                : undefined
            }
          />
        </div>
      </section>
    </main>
  );
}
