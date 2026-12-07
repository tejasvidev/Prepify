import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { dimensionLabels, dimensions, features, provisionalConfiguration, scoringConfigurationSchema } from "@/lib/competency/schema";
import { createWeightVersion } from "./actions";

export const instant = false;
const featureLabels = { solved: "Solved or activity frequency", difficulty: "Difficulty", recency: "Recency", coverage: "Topic coverage" } as const;
const notices: Record<string, string> = { "invalid-weights": "Each dimension needs non-negative whole-number weights totaling 1000 basis points.", "save-failed": "The new weight version could not be saved.", "weights-saved": "A new active weight version was saved. Previous versions remain available." };

export default async function AdminCompetencyPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin();
  const [{ notice }, versions] = await Promise.all([searchParams, prisma.competencyWeightVersion.findMany({ orderBy: { version: "desc" }, take: 20, include: { createdBy: { select: { name: true } } } })]);
  const active = versions.find((version) => version.isActive) ?? versions[0];
  const parsed = active ? scoringConfigurationSchema.safeParse(active.configuration) : null;
  const configuration = parsed?.success ? parsed.data : provisionalConfiguration;
  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Scoring configuration</p><h1 className="mt-3 text-3xl font-semibold">Competency weight versions</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Weights are integer basis points and must total 1000 for each dimension. Every change creates a new immutable version and audit event. Initial weights are provisional domain judgments, not empirically validated.</p>{notice && notices[notice] && <p role="status" className="mt-5 rounded-xl border border-[var(--border)] bg-white p-4 text-sm">{notices[notice]}</p>}
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Create a new version</h2><p className="mt-1 text-sm text-[var(--muted)]">Current version: {active ? `${active.label} · ${active.rulesetVersion}` : "no saved version"}. Missing features are excluded and remaining weights are renormalized.</p><form action={createWeightVersion} className="mt-5 space-y-6">{dimensions.map((dimension) => <fieldset key={dimension} className="rounded-xl border border-[var(--border)] p-4"><legend className="px-2 text-sm font-semibold">{dimensionLabels[dimension]}</legend><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{features.map((feature) => <label key={feature} className="text-sm">{featureLabels[feature]}<span className="mt-1 flex items-center gap-2"><input className="w-full rounded-lg border border-[var(--border)] px-3 py-2" type="number" min={0} max={1000} step={1} name={`${dimension}.${feature}`} defaultValue={configuration.weights[dimension][feature]} required /><span className="text-xs text-[var(--muted)]">bp</span></span></label>)}</div></fieldset>)}<button className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white">Save new weight version</button></form></section>
    <section className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Version history</h2>{versions.length === 0 ? <p className="mt-3 text-sm text-[var(--muted)]">No weight versions are saved.</p> : <ol className="mt-3 divide-y divide-[var(--border)]">{versions.map((version) => <li key={version.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="font-medium">v{version.version} · {version.label}{version.isActive ? " · Active" : ""}</span><span className="text-[var(--muted)]">{version.rulesetVersion} · {version.createdBy?.name ?? "System"} · {version.createdAt.toLocaleString()}</span></li>)}</ol>}</section><Link href="/admin" className="mt-6 inline-flex text-sm font-semibold text-[var(--brand)] underline">Back to admin overview</Link>
  </section></main>;
}
