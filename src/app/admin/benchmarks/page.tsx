import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { BenchmarkVersionDeactivation } from "@/components/admin/benchmark-version-deactivation";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { dimensionLabels, dimensions } from "@/lib/competency/schema";
import { placementGoals } from "@/lib/student-profile-schema";
import { createBenchmarkVersion } from "./actions";

export const instant = false;
const notices: Record<string, string> = {
  "invalid-input": "Enter a valid tier, label, rationale, and four targets from 0 to 100.",
  "save-failed": "The benchmark change could not be saved.",
  saved: "A new benchmark version is active. Older versions remain available for historical comparisons.",
  deactivated: "The active benchmark was deactivated.",
  "already-inactive": "That benchmark version is already inactive.",
  "not-found": "The requested benchmark version was not found.",
};

export default async function AdminBenchmarksPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin();
  const [{ notice }, versions] = await Promise.all([
    searchParams,
    prisma.benchmarkVersion.findMany({ orderBy: [{ placementGoal: "asc" }, { version: "desc" }], take: 60, include: { targets: true, createdBy: { select: { name: true } } } }),
  ]);
  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Placement benchmarks</p><h1 className="mt-3 text-3xl font-semibold">Reference profile versions</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Targets are configurable reference profiles, not validated company cutoffs or placement predictions. Each saved version replaces the active version for its tier; historical snapshots continue to reference their original version. Enter values only when there is an approved reference for them.</p>{notice && notices[notice] && <p role="status" className="mt-5 rounded-xl border border-[var(--border)] bg-white p-4 text-sm">{notices[notice]}</p>}
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Create a benchmark version</h2><form action={createBenchmarkVersion} className="mt-5 space-y-5"><label className="block text-sm font-medium">Placement tier<select className="mt-1 block w-full max-w-lg rounded-lg border border-[var(--border)] bg-white px-3 py-2" name="placementGoal" required>{placementGoals.map((goal) => <option key={goal.value} value={goal.value}>{goal.label}</option>)}</select></label><label className="block text-sm font-medium">Version label<input className="mt-1 block w-full max-w-lg rounded-lg border border-[var(--border)] px-3 py-2" name="label" maxLength={120} minLength={3} required placeholder="e.g. 2026 department reference" /></label><label className="block text-sm font-medium">Source and rationale<textarea className="mt-1 block w-full rounded-lg border border-[var(--border)] px-3 py-2" name="rationale" maxLength={1000} minLength={10} required rows={3} placeholder="Record where the target values came from and why they apply." /></label><fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-3 text-sm font-semibold">Targets (0–100)</legend>{dimensions.map((dimension) => <label key={dimension} className="text-sm">{dimensionLabels[dimension]}<input className="mt-1 block w-full rounded-lg border border-[var(--border)] px-3 py-2" type="number" min={0} max={100} step="0.01" name={`target.${dimension}`} required /></label>)}</fieldset><button className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white">Save and activate new version</button></form></section>
    <section className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Benchmark history</h2>{versions.length === 0 ? <p className="mt-3 text-sm text-[var(--muted)]">No benchmark targets are configured yet. Learners will see this state instead of fabricated comparisons.</p> : <ol className="mt-3 divide-y divide-[var(--border)]">{versions.map((version) => <li key={version.id} className="py-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{placementGoals.find((goal) => goal.value === version.placementGoal)?.label} · v{version.version} · {version.label}{version.isActive ? " · Active" : " · Inactive"}</p><p className="mt-1 text-sm text-[var(--muted)]">{version.rationale}</p><p className="mt-1 text-xs text-[var(--muted)]">Effective {version.effectiveAt.toLocaleDateString()} · Created by {version.createdBy?.name ?? "former administrator"}</p></div>{version.isActive && <BenchmarkVersionDeactivation id={version.id} label={version.label} />}</div><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{dimensions.map((dimension) => <div key={dimension} className="flex justify-between rounded-lg bg-[#f7f8fc] px-3 py-2"><dt>{dimensionLabels[dimension]}</dt><dd className="font-semibold tabular-nums">{Number(version.targets.find((target) => target.dimension === dimension)?.targetValue ?? 0).toFixed(2)}</dd></div>)}</dl></li>)}</ol>}</section><Link href="/admin" className="mt-6 inline-flex text-sm font-semibold text-[var(--brand)] underline">Back to admin overview</Link>
  </section></main>;
}
