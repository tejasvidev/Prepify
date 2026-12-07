import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { updateRoadmapItemStatus, generateRoadmap } from "./actions";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { placementGoals } from "@/lib/student-profile-schema";
import { roadmapPrerequisitesSchema, roadmapResourcesSchema } from "@/lib/roadmap/engine";

export const instant = false;

const notices: Record<string, string> = {
  "competency-unavailable": "Calculate a competency snapshot before generating your roadmap.",
  "gaps-unavailable": "Calculate skill gaps for your current placement goal and benchmark first.",
  "catalog-prerequisite-missing": "A recommended topic has a missing or archived prerequisite. Ask an administrator to review the learning catalog.",
  "catalog-prerequisite-cycle": "The learning catalog contains a prerequisite cycle; roadmap generation stopped safely.",
  "generation-failed": "The roadmap could not be generated. Try again after refreshing your competency gaps.",
  "already-current": "Your roadmap inputs have not changed, so no duplicate version was created.",
  generated: "A new roadmap version was saved.",
  "no-recommendations": "A roadmap evaluation was saved, but no mapped active topics match a positive scored gap yet.",
  "invalid-status": "Choose a valid roadmap status.",
  "item-unavailable": "That roadmap item is not available in your current roadmap.",
  "prerequisites-incomplete": "Finish every listed prerequisite before starting or completing this topic.",
  "status-save-failed": "The roadmap status could not be saved.",
  "status-saved": "Roadmap status and learning progress were updated.",
};

const statusLabels = { NOT_STARTED: "Not started", IN_PROGRESS: "In progress", COMPLETED: "Completed" } as const;

export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const student = await requireStudent();
  const [{ notice }, profile, latestCompetency, currentGap, versions] = await Promise.all([
    searchParams,
    prisma.studentProfile.findUnique({ where: { userId: student.id }, select: { placementGoal: true } }),
    prisma.competencySnapshot.findFirst({ where: { userId: student.id }, orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true } }),
    prisma.skillGapSnapshot.findFirst({
      where: { userId: student.id, benchmarkVersion: { isActive: true } }, orderBy: { createdAt: "desc" },
      select: { id: true, placementGoal: true, competencySnapshotId: true, benchmarkVersion: { select: { version: true, label: true } } },
    }),
    prisma.roadmapVersion.findMany({ where: { userId: student.id }, orderBy: { version: "desc" }, take: 8, include: { items: { orderBy: { priority: "asc" }, include: { topic: { select: { title: true, description: true } } } } } }),
  ]);
  const goalLabel = placementGoals.find((goal) => goal.value === profile?.placementGoal)?.label ?? "Placement goal not selected";
  const gapMatchesCurrent = Boolean(currentGap && currentGap.placementGoal === profile?.placementGoal && currentGap.competencySnapshotId === latestCompetency?.id);
  const current = versions.find((version) => version.isCurrent);
  const roadmapMatchesInputs = Boolean(current && gapMatchesCurrent && current.placementGoal === profile?.placementGoal && current.competencySnapshotId === latestCompetency?.id && current.skillGapSnapshotId === currentGap?.id);

  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><nav className="flex items-center gap-4"><Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Dashboard</Link><SignOutButton /></nav></div></header><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Rule-based learning plan</p><h1 className="mt-3 text-3xl font-semibold">Your personalized roadmap</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Recommendations use your saved placement goal, latest scored positive competency gaps, mapped learning topics, prerequisites, approved resources, and topic progress. Goal: <strong>{goalLabel}</strong>. Generation is deterministic and does not claim machine-learning predictions.</p>{notice && notices[notice] && <p role="status" className="mt-5 rounded-xl border border-[var(--border)] bg-white p-4 text-sm">{notices[notice]}</p>}
    <section className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-white p-5"><div><h2 className="font-semibold">Roadmap inputs</h2><p className="mt-1 text-sm text-[var(--muted)]">{latestCompetency ? `Competency evidence from ${latestCompetency.createdAt.toLocaleString()}` : "No competency snapshot"}{currentGap ? ` · benchmark v${currentGap.benchmarkVersion.version} ${currentGap.benchmarkVersion.label}` : " · no active skill-gap snapshot"}</p>{current && <p className="mt-1 text-sm text-[var(--muted)]">Roadmap v{current.version} · {current.createdAt.toLocaleString()} · {roadmapMatchesInputs ? "matches current inputs" : "out of date; refresh to adapt"}</p>}</div><form action={generateRoadmap}><button disabled={!gapMatchesCurrent} className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{current ? "Generate or refresh roadmap" : "Generate roadmap"}</button></form></section>
    {!gapMatchesCurrent && <p className="mt-5 rounded-xl border border-dashed border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">For a current roadmap, first choose a placement goal, configure its benchmark, calculate a competency snapshot, and save the corresponding skill-gap comparison.</p>}
    {current && <section className="mt-8 space-y-4" aria-label="Current roadmap items"><div className="flex flex-wrap items-baseline justify-between gap-3"><h2 className="text-xl font-semibold">Recommended topic sequence</h2><p className="text-sm text-[var(--muted)]">{current.items.length} topics · roadmap v{current.version}</p></div><p className="rounded-xl bg-white p-4 text-sm leading-6 text-[var(--muted)]">{current.changeSummary}</p>{current.items.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">There are no mapped active topics for positive, available gaps. An administrator can map learning topics to research dimensions in the learning catalog.</p> : current.items.map((item) => {
      const prerequisites = roadmapPrerequisitesSchema.safeParse(item.prerequisites);
      const resources = roadmapResourcesSchema.safeParse(item.resources);
      const prereqList = prerequisites.success ? prerequisites.data : [];
      const resourceList = resources.success ? resources.data : [];
      return <article key={item.id} className="rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide text-[var(--brand)]">Priority {item.priority}</p><h3 className="mt-1 text-lg font-semibold">{item.topic.title}</h3>{item.topic.description && <p className="mt-1 text-sm text-[var(--muted)]">{item.topic.description}</p>}<p className="mt-3 text-sm leading-6">{item.reason}</p></div><span className="rounded-full bg-[#f1f4fa] px-3 py-1 text-xs font-semibold">{statusLabels[item.status]}</span></div>
        {prereqList.length > 0 && <div className="mt-4 rounded-xl bg-[#f7f8fc] p-3"><h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Prerequisites</h4><ul className="mt-2 space-y-1 text-sm">{prereqList.map((prerequisite) => <li key={prerequisite.id} className="flex justify-between gap-3"><span>{prerequisite.title}</span><span className="text-xs text-[var(--muted)]">{prerequisite.completeAtGeneration ? "Completed when generated" : "Complete before this topic"}</span></li>)}</ul></div>}
        {resourceList.length > 0 && <div className="mt-4"><h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Resources and practice</h4><ul className="mt-2 space-y-2">{resourceList.map((resource) => <li key={resource.id} className="flex flex-wrap items-start justify-between gap-2 text-sm"><div><a href={resource.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--brand)] underline">{resource.title}</a><span className="ml-2 rounded-full bg-[#f1f4fa] px-2 py-0.5 text-xs">{resource.kind.replaceAll("_", " ")}</span>{resource.description && <p className="mt-1 text-xs text-[var(--muted)]">{resource.description}</p>}</div>{resource.difficulty && <span className="text-xs capitalize text-[var(--muted)]">{resource.difficulty}</span>}</li>)}</ul></div>}
        <form action={updateRoadmapItemStatus} className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4"><input type="hidden" name="itemId" value={item.id} /><label htmlFor={`status-${item.id}`} className="text-sm font-medium">Progress</label><select id={`status-${item.id}`} name="status" defaultValue={item.status} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button className="rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--brand)]">Save progress</button></form>
      </article>;
    })}</section>}
    {versions.length > 1 && <section className="mt-10 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Roadmap history</h2><ol className="mt-3 divide-y divide-[var(--border)]">{versions.filter((version) => !version.isCurrent).map((version) => <li key={version.id} className="py-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">Version {version.version} · {placementGoals.find((goal) => goal.value === version.placementGoal)?.label ?? version.placementGoal}</p><p className="text-xs text-[var(--muted)]">{version.createdAt.toLocaleString()}</p></div><p className="mt-1 text-sm text-[var(--muted)]">{version.changeSummary}</p></li>)}</ol></section>}
    <div className="mt-7 flex flex-wrap gap-5"><Link href="/gaps" className="text-sm font-semibold text-[var(--brand)] underline">Review competency gaps</Link><Link href="/learn" className="text-sm font-semibold text-[var(--brand)] underline">Browse learning catalog</Link><Link href="/onboarding" className="text-sm font-semibold text-[var(--brand)] underline">Change placement goal</Link></div>
  </section></main>;
}
