import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { dimensionLabels, dimensions } from "@/lib/competency/schema";
import { recalculateCompetency } from "./actions";
import { requestAdaptiveEvaluation } from "./adaptive-actions";

export const instant = false;
const notices: Record<string, string> = {
  "configuration-unavailable": "The scoring configuration is not available. Contact an administrator.",
  "already-current": "This profile is already evaluated for its latest imported activity and weight version.",
  "calculated": "A new competency snapshot was saved.",
  "no-activity": "A snapshot was saved as insufficient evidence. No activity has been imported yet.",
  "calculation-failed": "The competency snapshot could not be saved. Try again later.",
  "evaluation-queue-failed": "The adaptive evaluation could not be queued.",
  "evaluation-failed": "The adaptive evaluation failed. Review its history and retry after the issue is resolved.",
  "evaluation-partial": "Evaluation completed with a limitation. Review its history for details.",
  "evaluation-succeeded": "Your competency, gaps, and roadmap were re-evaluated.",
};

export default async function CompetencyPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const student = await requireStudent();
  const [{ notice }, latest, activityCount, configuration, evaluationRuns] = await Promise.all([
    searchParams,
    prisma.competencySnapshot.findFirst({ where: { userId: student.id }, orderBy: { createdAt: "desc" }, include: { weightVersion: { select: { version: true, label: true, rulesetVersion: true } }, scores: true } }),
    prisma.codingActivity.count({ where: { connection: { userId: student.id } } }),
    prisma.competencyWeightVersion.findFirst({ where: { isActive: true }, orderBy: { version: "desc" }, select: { version: true, label: true, rulesetVersion: true } }),
    prisma.adaptiveEvaluationRun.findMany({ where: { userId: student.id }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, trigger: true, status: true, attempt: true, startedAt: true, finishedAt: true, summary: true, errorCode: true } }),
  ]);
  const scores = new Map(latest?.scores.map((score) => [score.dimension, score]));
  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><nav className="flex items-center gap-4"><Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Dashboard</Link><SignOutButton /></nav></div></header><section className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Research competency profile</p><h1 className="mt-3 text-3xl font-semibold">Your coding competency</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">The four dimensions are calculated independently from imported coding activity. Curated problem links are not counted as submissions. Scores use a provisional, configurable rule set and have not been empirically validated.</p>{notice && notices[notice] && <p role="status" className="mt-5 rounded-xl border border-[var(--border)] bg-white p-4 text-sm">{notices[notice]}</p>}
    <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-white p-5"><div><p className="font-semibold">Imported activity: {activityCount}</p><p className="mt-1 text-sm text-[var(--muted)]">{latest ? `Latest snapshot ${latest.createdAt.toLocaleString()} · ${latest.sourceActivityCount} source records · ${latest.weightVersion.label} (${latest.weightVersion.rulesetVersion})` : `Active scoring configuration: ${configuration?.label ?? "unavailable"}`}</p></div><form action={recalculateCompetency}><button disabled={!configuration} className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Calculate current snapshot</button></form></div>
    {latest ? <section className="mt-7 grid gap-4 sm:grid-cols-2">{dimensions.map((dimension) => { const result = scores.get(dimension); return <article key={dimension} className="rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{dimensionLabels[dimension]}</h2>{result?.status === "AVAILABLE" ? <span className="text-2xl font-semibold tabular-nums">{Number(result.score).toFixed(2)}<span className="text-sm text-[var(--muted)]"> / 100</span></span> : <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Insufficient evidence</span>}</div><p className="mt-3 text-sm leading-6 text-[var(--muted)]">{result?.explanation ?? "No score result was stored for this dimension."}</p></article>; })}</section> : <p className="mt-7 rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">No competency snapshot yet. Calculate one after activity has been imported; with no imported activity it will be saved as insufficient evidence.</p>}
    <p className="mt-7 text-xs leading-5 text-[var(--muted)]">These dimensions describe coding activity evidence, not hiring eligibility or placement outcomes. Quiz and mock-test results are kept separate.</p><Link href="/practice/coding" className="mt-5 inline-flex text-sm font-semibold text-[var(--brand)] underline">Browse external coding problems</Link>
    <section className="mt-9 rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-semibold">Adaptive re-evaluation</h2><p className="mt-1 text-sm text-[var(--muted)]">Recalculate from imported activity, compare your goal benchmark, and update your roadmap if the inputs change. Manual evaluation does not fetch external activity.</p></div><form action={requestAdaptiveEvaluation}><button className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white">Re-evaluate profile</button></form></div>
      <h3 className="mt-6 text-sm font-semibold">Recent evaluation history</h3>{evaluationRuns.length ? <ol className="mt-3 divide-y divide-[var(--border)]">{evaluationRuns.map((run) => <li key={run.id} className="py-3"><div className="flex flex-wrap justify-between gap-2"><span className="text-sm font-medium">{run.trigger === "WEEKLY" ? "Weekly scheduled" : "Manual"} · {run.status.toLowerCase()} · attempt {run.attempt}</span><time className="text-xs text-[var(--muted)]">{(run.finishedAt ?? run.startedAt)?.toLocaleString() ?? "Queued"}</time></div>{run.summary && <p className="mt-1 text-sm text-[var(--muted)]">{run.summary}</p>}{run.errorCode && <p className="mt-1 text-xs text-amber-800">Reference: {run.errorCode}</p>}</li>)}</ol> : <p className="mt-2 text-sm text-[var(--muted)]">No adaptive evaluations have been run yet.</p>}
    </section>
  </section></main>;
}
