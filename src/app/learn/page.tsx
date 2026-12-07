import Link from "next/link";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { SignOutButton } from "@/components/sign-out-button";
import { setTopicProgress, toggleResourceBookmark } from "@/app/admin/learning/actions";
import { createResourceSubmission, updateResourceSubmission, withdrawResourceSubmission } from "./submission-actions";

export const instant = false;

const notices: Record<string, string> = {
  "progress-saved": "Your topic progress was saved.",
  "bookmark-updated": "Your resource bookmarks were updated.",
  "progress-error": "Could not save progress. Please try again.",
  "bookmark-error": "Could not update the bookmark. Please try again.",
  "submission-invalid": "Check the title, HTTPS link, type, and topic, then try again.",
  "submission-topic-unavailable": "That topic is no longer active. Choose an active topic.",
  "submission-duplicate": "An active shared resource already uses that link for this topic.",
  "submission-save-failed": "Your submission could not be saved. Please try again.",
  "submission-created": "Your resource is pending administrator review.",
  "submission-updated": "Your submission was saved and is pending review.",
  "submission-not-editable": "Only pending submissions or submissions requesting changes can be edited or withdrawn.",
  "submission-withdrawn": "Your pending submission was withdrawn.",
};

type Resource = {
  id: string; title: string; description: string | null; url: string; kind: string; difficulty: string | null;
  bookmarks: Array<{ userId: string }>;
};
type Topic = {
  id: string; title: string; description: string | null;
  progress: Array<{ status: string }>;
  resources: Resource[];
  children: Array<{ id: string; title: string; description: string | null; progress: Array<{ status: string }>; resources: Resource[] }>;
  prerequisites: Array<{ prerequisite: { title: string } }>;
};

function TopicCard({ topic }: { topic: Topic }) {
  const status = topic.progress[0]?.status ?? "not_started";
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold">{topic.title}</h4>
          {topic.description && <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{topic.description}</p>}
          {topic.prerequisites.length > 0 && <p className="mt-2 text-xs text-[var(--muted)]">Prerequisites: {topic.prerequisites.map(({ prerequisite }) => prerequisite.title).join(", ")}</p>}
        </div>
        <span className="rounded-full bg-[#f2f4f9] px-3 py-1 text-xs font-semibold capitalize">{status.replaceAll("_", " ")}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <form action={setTopicProgress}>
          <input type="hidden" name="topicId" value={topic.id} />
          <input type="hidden" name="status" value="in_progress" />
          <button className="rounded-full border border-[var(--border)] px-3 py-2 text-xs font-semibold hover:border-[var(--brand)]">Mark in progress</button>
        </form>
        <form action={setTopicProgress}>
          <input type="hidden" name="topicId" value={topic.id} />
          <input type="hidden" name="status" value="completed" />
          <button className="rounded-full bg-[var(--brand)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-dark)]">Mark complete</button>
        </form>
      </div>
      {topic.resources.length > 0 && <ul className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
        {topic.resources.map((resource) => <li key={resource.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <a href={resource.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--brand)] underline-offset-4 hover:underline">{resource.title}</a>
            <span className="ml-2 text-xs capitalize text-[var(--muted)]">{resource.kind.replaceAll("_", " ")}{resource.difficulty ? ` · ${resource.difficulty}` : ""}</span>
            {resource.description && <p className="mt-1 text-xs text-[var(--muted)]">{resource.description}</p>}
          </div>
          <form action={toggleResourceBookmark}>
            <input type="hidden" name="resourceId" value={resource.id} />
            <button className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold">{resource.bookmarks.length ? "Remove bookmark" : "Bookmark"}</button>
          </form>
        </li>)}
      </ul>}
      {topic.children.length > 0 && <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
        <h5 className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Subtopics</h5>
        {topic.children.map((child) => <div key={child.id} className="rounded-xl bg-[#f7f8fc] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h5 className="font-medium">{child.title}</h5><span className="text-xs capitalize text-[var(--muted)]">{(child.progress[0]?.status ?? "not_started").replaceAll("_", " ")}</span></div>
          {child.description && <p className="mt-1 text-sm text-[var(--muted)]">{child.description}</p>}
          <div className="mt-3 flex gap-2">
            <form action={setTopicProgress}><input type="hidden" name="topicId" value={child.id} /><input type="hidden" name="status" value="in_progress" /><button className="text-xs font-semibold text-[var(--brand)]">Start</button></form>
            <form action={setTopicProgress}><input type="hidden" name="topicId" value={child.id} /><input type="hidden" name="status" value="completed" /><button className="text-xs font-semibold text-[var(--brand)]">Complete</button></form>
          </div>
          {child.resources.length > 0 && <ul className="mt-3 space-y-2">{child.resources.map((resource) => <li key={resource.id} className="flex flex-wrap justify-between gap-2 text-sm"><a href={resource.url} target="_blank" rel="noreferrer" className="text-[var(--brand)] underline-offset-4 hover:underline">{resource.title}</a><form action={toggleResourceBookmark}><input type="hidden" name="resourceId" value={resource.id} /><button className="text-xs font-semibold">{resource.bookmarks.length ? "Remove bookmark" : "Bookmark"}</button></form></li>)}</ul>}
        </div>)}
      </div>}
    </article>
  );
}

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ notice?: string; confirmWithdraw?: string }> }) {
  const user = await requireStudent();
  const { notice, confirmWithdraw } = await searchParams;
  const [subjects, submissionTopics, submissions] = await Promise.all([prisma.subject.findMany({
    where: { isActive: true, slug: { in: ["dsa", "dbms", "operating-systems", "computer-networks"] } },
    orderBy: { sortOrder: "asc" },
    include: {
      units: {
        where: { isActive: true }, orderBy: { sortOrder: "asc" },
        include: {
          topics: {
            where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" },
            include: {
              progress: { where: { userId: user.id }, select: { status: true } },
              prerequisites: { include: { prerequisite: { select: { title: true } } } },
              resources: { where: { isActive: true }, orderBy: { title: "asc" }, include: { bookmarks: { where: { userId: user.id }, select: { userId: true } } } },
              children: {
                where: { isActive: true }, orderBy: { sortOrder: "asc" },
                include: {
                  progress: { where: { userId: user.id }, select: { status: true } },
                  resources: { where: { isActive: true }, orderBy: { title: "asc" }, include: { bookmarks: { where: { userId: user.id }, select: { userId: true } } } },
                },
              },
            },
          },
        },
      },
    },
  }),
  prisma.learningTopic.findMany({ where: { isActive: true, unit: { isActive: true, subject: { isActive: true } } }, orderBy: [{ unit: { subject: { sortOrder: "asc" } } }, { unit: { sortOrder: "asc" } }, { sortOrder: "asc" }], select: { id: true, title: true, unit: { select: { title: true, subject: { select: { name: true } } } } } }),
  prisma.resourceSubmission.findMany({ where: { studentId: user.id }, orderBy: { createdAt: "desc" }, take: 20, include: { topic: { select: { title: true, unit: { select: { title: true, subject: { select: { name: true } } } } } }, reviews: { orderBy: { createdAt: "desc" }, take: 5, include: { reviewer: { select: { name: true } } } }, publishedResource: { select: { id: true } } } }),
  ]);
  const message = notice ? notices[notice] : undefined;

  return <main className="min-h-screen bg-[#f7f8fc]">
    <header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><nav className="flex items-center gap-4"><Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Dashboard</Link><SignOutButton /></nav></div></header>
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Learning modules</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Learn by subject</h1>
      <p className="mt-2 max-w-3xl leading-7 text-[var(--muted)]">Browse the learning catalog and keep your topic progress. External coding tasks open on their source platform; Prepify does not execute code.</p>
      {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{message}</p>}
      <div className="mt-8 space-y-8">{subjects.map((subject) => <section key={subject.id} id={subject.slug} className="scroll-mt-6">
        <h2 className="text-2xl font-semibold">{subject.name}</h2>{subject.description && <p className="mt-1 text-sm text-[var(--muted)]">{subject.description}</p>}
        {subject.units.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">No learning units have been added yet.</p> : <div className="mt-4 space-y-6">{subject.units.map((unit) => <section key={unit.id} className="rounded-2xl border border-[var(--border)] bg-[#f0f3f9] p-4 sm:p-6"><h3 className="text-lg font-semibold">{unit.title}</h3>{unit.description && <p className="mt-1 text-sm text-[var(--muted)]">{unit.description}</p>}
          {unit.topics.length === 0 ? <p className="mt-3 text-sm text-[var(--muted)]">No topics in this unit yet.</p> : <div className="mt-4 grid gap-4 lg:grid-cols-2">{unit.topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div>}
        </section>)}</div>}
      </section>)}
      {subjects.length === 0 && <p className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">The learning catalog is unavailable right now. Please try again later.</p>}
      </div>
      <section id="resource-submissions" className="mt-12 scroll-mt-6 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Shared learning library</p><h2 className="mt-2 text-2xl font-semibold">Suggest a resource</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Submissions start private and pending review. Only an administrator’s approval publishes a resource in the shared catalog. Submit HTTPS links or notes with a source link; do not include private or copyrighted material without permission.</p>
        <form action={createResourceSubmission} className="mt-5 grid gap-3 rounded-xl bg-[#f7f8fc] p-4 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Learning topic<select name="topicId" required className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2">{submissionTopics.map((topic) => <option key={topic.id} value={topic.id}>{topic.unit.subject.name} / {topic.unit.title} / {topic.title}</option>)}</select></label>
          <label className="text-sm font-medium sm:col-span-2">Title<input name="title" required minLength={3} maxLength={200} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label>
          <label className="text-sm font-medium sm:col-span-2">HTTPS source link<input name="url" type="url" required maxLength={2048} placeholder="https://..." className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label>
          <label className="text-sm font-medium">Type<select name="kind" className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"><option value="article">Article</option><option value="video">Video</option><option value="notes">Notes</option><option value="external_problem">External problem</option></select></label>
          <label className="text-sm font-medium">Description or notes<textarea name="description" maxLength={3000} rows={3} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label>
          <button disabled={submissionTopics.length === 0} className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-start">Submit for review</button>
        </form>
        <h3 className="mt-8 text-lg font-semibold">Your submissions</h3>
        {submissions.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted)]">You have not submitted a resource yet.</p> : <ul className="mt-3 space-y-4">{submissions.map((submission) => {
          const editable = submission.status === "PENDING" || submission.status === "CHANGES_REQUESTED";
          return <li id={`submission-${submission.id}`} key={submission.id} className="scroll-mt-6 rounded-xl border border-[var(--border)] p-4"><div className="flex flex-wrap justify-between gap-2"><div><h4 className="font-semibold">{submission.title}</h4><p className="mt-1 text-xs text-[var(--muted)]">{submission.topic.unit.subject.name} / {submission.topic.unit.title} / {submission.topic.title} · {submission.kind.replaceAll("_", " ")}</p></div><span className="h-fit rounded-full bg-[#f2f4f9] px-3 py-1 text-xs font-semibold">{submission.status.replaceAll("_", " ").toLowerCase()}</span></div><a href={submission.url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-sm text-[var(--brand)] underline">Open submitted link</a>{submission.description && <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--muted)]">{submission.description}</p>}
            {submission.reviews.length > 0 && <div className="mt-3 rounded-lg bg-[#f7f8fc] p-3"><h5 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Review history</h5>{submission.reviews.map((review) => <p key={review.id} className="mt-2 text-sm">{review.decision.replaceAll("_", " ").toLowerCase()} · {review.createdAt.toLocaleString()}: {review.reason}</p>)}</div>}
            {editable && <div className="mt-4 border-t border-[var(--border)] pt-4"><p className="text-sm font-medium">{submission.status === "CHANGES_REQUESTED" ? "Update and resubmit" : "Edit pending submission"}</p><form action={updateResourceSubmission} className="mt-3 grid gap-3 sm:grid-cols-2"><input type="hidden" name="submissionId" value={submission.id} /><label className="text-sm font-medium sm:col-span-2">Topic<select name="topicId" required defaultValue={submission.topicId} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2">{submissionTopics.map((topic) => <option key={topic.id} value={topic.id}>{topic.unit.subject.name} / {topic.unit.title} / {topic.title}</option>)}</select></label><label className="text-sm font-medium sm:col-span-2">Title<input name="title" required minLength={3} maxLength={200} defaultValue={submission.title} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label><label className="text-sm font-medium sm:col-span-2">HTTPS source link<input name="url" type="url" required maxLength={2048} defaultValue={submission.url} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label><label className="text-sm font-medium">Type<select name="kind" defaultValue={submission.kind} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"><option value="article">Article</option><option value="video">Video</option><option value="notes">Notes</option><option value="external_problem">External problem</option></select></label><label className="text-sm font-medium">Description or notes<textarea name="description" maxLength={3000} rows={3} defaultValue={submission.description ?? ""} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2" /></label><button className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--brand)] sm:col-span-2 sm:justify-self-start">Save and submit for review</button></form>
              {confirmWithdraw === submission.id ? <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3"><p className="text-sm font-medium">Withdraw this pending submission?</p><div className="mt-3 flex gap-2"><form action={withdrawResourceSubmission}><input type="hidden" name="submissionId" value={submission.id} /><button className="rounded-full bg-red-700 px-3 py-2 text-sm font-semibold text-white">Confirm withdrawal</button></form><Link href="/learn#resource-submissions" className="rounded-full border border-[var(--border)] bg-white px-3 py-2 text-sm font-semibold">Keep submission</Link></div></div> : <Link href={`/learn?confirmWithdraw=${encodeURIComponent(submission.id)}#submission-${submission.id}`} className="mt-4 inline-flex text-sm font-semibold text-red-700 underline">Withdraw pending submission</Link>}</div>}
          </li>;
        })}</ul>}
      </section>
    </section>
  </main>;
}
