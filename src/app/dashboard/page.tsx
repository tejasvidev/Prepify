import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { isStudentProfileComplete, placementGoals } from "@/lib/student-profile-schema";
import { SignOutButton } from "@/components/sign-out-button";
import { markNotificationRead } from "./actions";

export const instant = false;

export default async function DashboardPage() {
  const user = await requireStudent();
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile || !isStudentProfileComplete(profile)) {
    redirect("/onboarding");
  }

  const notifications = await prisma.userNotification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 });

  const goalLabel = placementGoals.find(
    ({ value }) => value === profile.placementGoal,
  )?.label;

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
        <Link href="/" className="text-xl font-bold tracking-tight">prepify</Link>
        <SignOutButton />
      </header>
      <section className="py-12 sm:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Student profile</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Welcome, {user.name}</h1>
        <p className="mt-3 text-[var(--muted)]">Signed in as {user.email}. Your profile is saved and ready for the next preparation modules.</p>
        <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-6" aria-label="Evaluation notifications">
          <h2 className="text-lg font-semibold">Evaluation updates</h2>
          {notifications.length ? <ul className="mt-3 divide-y divide-[var(--border)]">{notifications.map((notification) => <li key={notification.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><div><p className="font-medium">{notification.title}{!notification.readAt && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-800">New</span>}</p><p className="mt-1 text-sm text-[var(--muted)]">{notification.body}</p><Link href={notification.href} className="mt-1 inline-flex text-sm font-semibold text-[var(--brand)] underline">Review update</Link></div>{!notification.readAt && <form action={markNotificationRead}><input type="hidden" name="notificationId" value={notification.id} /><button className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold">Mark read</button></form>}</li>)}</ul> : <p className="mt-2 text-sm text-[var(--muted)]">No evaluation changes to report yet.</p>}
        </section>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-white p-6">
            <h2 className="font-semibold">Academic details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-[var(--muted)]">Institution</dt><dd className="mt-0.5 font-medium">{profile.institution}</dd></div>
              <div><dt className="text-[var(--muted)]">Branch or discipline</dt><dd className="mt-0.5 font-medium">{profile.discipline}</dd></div>
              <div><dt className="text-[var(--muted)]">Graduation year</dt><dd className="mt-0.5 font-medium">{profile.graduationYear}</dd></div>
            </dl>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-white p-6">
            <h2 className="font-semibold">Placement goal</h2>
            <p className="mt-4 text-lg font-semibold">{goalLabel ?? "Goal unavailable"}</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">This tier is a reference profile for future recommendations, not a hiring guarantee.</p>
          </div>
        </div>
        <Link href="/onboarding" className="mt-6 inline-flex rounded-full border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--brand)] hover:border-[var(--brand)]">
          Edit profile and goal
        </Link>
        <div className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Coding competency profile</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Review separate competency dimensions calculated from imported coding activity, with evidence and configuration version.</p>
          <Link href="/competency" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">View competency profile</Link>
        </div>
        <div className="mt-5 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Placement goal gaps</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Compare available coding competency evidence with your selected tier’s active reference benchmark and review ranked gaps.</p>
          <Link href="/gaps" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">View skill gaps</Link>
        </div>
        <div className="mt-5 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Personalized roadmap</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Follow a transparent topic sequence based on your latest competency gaps, learning catalog, prerequisites, and progress.</p>
          <Link href="/roadmap" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">View roadmap</Link>
        </div>
        <div className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Coding problem list</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Choose starter problems grouped by LeetCode, CodeChef, and HackerEarth, then solve them on the original platform.</p>
          <Link href="/practice/coding" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Browse coding problems</Link>
        </div>
        <div className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Coding platform activity</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Manage platform profile consent and review synchronization availability and history.</p>
          <Link href="/platforms" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Manage platform profiles</Link>
        </div>
        <div className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Learning modules</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Browse DSA, DBMS, Operating Systems, and Computer Networks. Your topic progress and saved resources are private to your account.</p>
          <Link href="/learn" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Open learning catalog</Link>
        </div>
        <div className="mt-5 rounded-2xl border border-[var(--border)] bg-white p-6">
          <h2 className="text-lg font-semibold">Practice and assessments</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Practice aptitude topics, take published quizzes and mock tests, and review your attempt history. These scores remain separate from coding competency.</p>
          <Link href="/assessments" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Open practice</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-white p-6">
            <h2 className="text-lg font-semibold">Interview preparation</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Browse question categories, save questions, open reference notes, and track what you have prepared or want to revisit.</p>
            <Link href="/interview" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Open interview library</Link>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-white p-6">
            <h2 className="text-lg font-semibold">Resume versions</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Store private PDF or DOCX versions by target role and download or remove your own files.</p>
            <Link href="/resumes" className="mt-4 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Manage resumes</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
