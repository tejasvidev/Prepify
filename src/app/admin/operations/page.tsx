import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

const platformLabels = { LEETCODE: "LeetCode", CODECHEF: "CodeChef", HACKERRANK: "HackerRank", GEEKSFORGEEKS: "GeeksforGeeks" } as const;

export default async function AdminOperationsPage() {
  const admin = await requireAdmin();
  let evaluationRuns = null;
  let syncRuns = null;
  try {
    [evaluationRuns, syncRuns] = await Promise.all([
      prisma.adaptiveEvaluationRun.findMany({ orderBy: { createdAt: "desc" }, take: 50, select: { id: true, userId: true, trigger: true, status: true, attempt: true, startedAt: true, finishedAt: true, errorCode: true, summary: true, createdAt: true } }),
      prisma.platformSync.findMany({ orderBy: { startedAt: "desc" }, take: 50, include: { connection: { select: { platform: true } } } }),
    ]);
  } catch {
    // Render an actionable unavailable state without exposing DB diagnostics.
  }
  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">System operations</p><h1 className="mt-3 text-3xl font-semibold">Synchronization and evaluation</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Review recorded job and platform-source outcomes. An unavailable source means Prepify could not access authorized activity; it is not a successful synchronization.</p>
    {!evaluationRuns || !syncRuns ? <p role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Operation history is temporarily unavailable. Check the runtime database permissions and reload.</p> : <>
      <section className="mt-8"><h2 className="text-xl font-semibold">Adaptive evaluations</h2>{evaluationRuns.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">No evaluation runs yet.</p> : <div className="mt-4 overflow-x-auto rounded-2xl border border-[var(--border)] bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#f7f8fc] text-xs uppercase tracking-wide text-[var(--muted)]"><tr><th className="p-3">Started</th><th className="p-3">Learner reference</th><th className="p-3">Trigger</th><th className="p-3">Status</th><th className="p-3">Attempt</th><th className="p-3">Result / error</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{evaluationRuns.map((run) => <tr key={run.id}><td className="p-3">{(run.startedAt ?? run.createdAt).toLocaleString()}</td><td className="p-3 font-mono text-xs">{run.userId}</td><td className="p-3">{run.trigger.toLowerCase()}</td><td className="p-3 font-semibold">{run.status.toLowerCase()}</td><td className="p-3">{run.attempt}</td><td className="max-w-md p-3"><p>{run.summary ?? "No result summary"}</p>{run.errorCode && <p className="mt-1 text-xs text-amber-800">{run.errorCode}</p>}</td></tr>)}</tbody></table></div>}</section>
      <section className="mt-10"><h2 className="text-xl font-semibold">Platform synchronization history</h2>{syncRuns.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">No synchronization attempts recorded.</p> : <div className="mt-4 overflow-x-auto rounded-2xl border border-[var(--border)] bg-white"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-[#f7f8fc] text-xs uppercase tracking-wide text-[var(--muted)]"><tr><th className="p-3">Started</th><th className="p-3">Platform</th><th className="p-3">Status</th><th className="p-3">Activities</th><th className="p-3">Safe diagnostic</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{syncRuns.map((sync) => <tr key={sync.id}><td className="p-3">{sync.startedAt.toLocaleString()}</td><td className="p-3">{platformLabels[sync.connection.platform]}</td><td className="p-3 font-semibold">{sync.status.toLowerCase()}</td><td className="p-3">{sync.activityCount}</td><td className="max-w-md p-3"><p>{sync.safeMessage ?? "No diagnostic message"}</p>{sync.errorCode && <p className="mt-1 text-xs text-amber-800">{sync.errorCode}</p>}</td></tr>)}</tbody></table></div>}</section>
    </>}
  </section></main>;
}
