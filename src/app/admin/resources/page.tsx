import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { reviewResourceSubmission } from "./actions";

export const instant = false;

const notices: Record<string, string> = {
  "review-invalid": "Select a review decision and enter a short reason.",
  "review-save-failed": "The review could not be saved. No publication was made.",
  "review-duplicate": "An active shared resource already uses this link for the selected topic.",
  "review-unavailable": "This submission is no longer pending or its topic is inactive.",
  "review-saved": "The submission decision and review history were saved.",
};

export default async function AdminResourcesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin();
  const [{ notice }, submissions] = await Promise.all([
    searchParams,
    prisma.resourceSubmission.findMany({
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }], take: 60,
      include: {
        student: { select: { name: true, email: true } },
        topic: { select: { title: true, unit: { select: { title: true, subject: { select: { name: true } } } } } },
        reviews: { orderBy: { createdAt: "desc" }, take: 3, include: { reviewer: { select: { name: true } } } },
        publishedResource: { select: { id: true } },
      },
    }),
  ]);
  const pending = submissions.filter((submission) => submission.status === "PENDING");
  const history = submissions.filter((submission) => submission.status !== "PENDING");
  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Content moderation</p><h1 className="mt-3 text-3xl font-semibold">Student resource submissions</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Only approved submissions are published to the shared learning catalog. Each decision requires a reason and is retained in review and audit history.</p>
    {notice && notices[notice] && <p role="status" className="mt-5 rounded-xl border border-[var(--border)] bg-white p-4 text-sm">{notices[notice]}</p>}
    <section className="mt-8"><h2 className="text-xl font-semibold">Pending review ({pending.length})</h2>{pending.length === 0 ? <p className="mt-3 rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">No submissions are waiting for review.</p> : <div className="mt-4 space-y-4">{pending.map((submission) => <article key={submission.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{submission.topic.unit.subject.name} / {submission.topic.unit.title} / {submission.topic.title} · {submission.kind.replaceAll("_", " ")}</p><h3 className="mt-2 text-lg font-semibold">{submission.title}</h3><p className="mt-1 text-sm">Submitted by {submission.student.name} ({submission.student.email}) · {submission.createdAt.toLocaleString()}</p></div><span className="h-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">Pending</span></div>{submission.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">{submission.description}</p>}<a href={submission.url} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-sm font-medium text-[var(--brand)] underline">Review external link</a>{submission.reviews.map((review) => <p key={review.id} className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">Earlier decision: {review.decision.replaceAll("_", " ").toLowerCase()} · {review.reason}</p>)}<form action={reviewResourceSubmission} className="mt-5 grid gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-[1fr_2fr_auto]"><input type="hidden" name="submissionId" value={submission.id} /><label className="text-sm font-medium">Decision<select name="decision" required className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"><option value="APPROVED">Approve and publish</option><option value="CHANGES_REQUESTED">Request changes</option><option value="REJECTED">Reject</option></select></label><label className="text-sm font-medium">Reason<textarea name="reason" required minLength={3} maxLength={1000} rows={2} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label><button className="self-end rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white">Save decision</button></form></article>)}</div>}</section>
    <section className="mt-10"><h2 className="text-xl font-semibold">Recent decisions</h2>{history.length === 0 ? <p className="mt-3 rounded-xl bg-white p-4 text-sm text-[var(--muted)]">No reviewed submissions yet.</p> : <ul className="mt-4 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-white px-5">{history.map((submission) => <li key={submission.id} className="py-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{submission.title} · {submission.status.replaceAll("_", " ").toLowerCase()}</p><p className="mt-1 text-xs text-[var(--muted)]">{submission.student.name} · {submission.topic.title} · updated {submission.updatedAt.toLocaleString()}</p></div>{submission.publishedResource && <span className="text-xs font-semibold text-emerald-800">Published</span>}</div>{submission.reviews.map((review) => <p key={review.id} className="mt-2 text-sm text-[var(--muted)]">{review.decision.replaceAll("_", " ").toLowerCase()} by {review.reviewer?.name ?? "former administrator"} · {review.createdAt.toLocaleString()}: {review.reason}</p>)}</li>)}</ul>}</section>
  </section></main>;
}
