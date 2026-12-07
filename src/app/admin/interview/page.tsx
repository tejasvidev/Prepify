import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { createInterviewQuestion, toggleInterviewQuestionPublication } from "./actions";

export const instant = false;

const notices: Record<string, string> = {
  "invalid-question": "Check the question, category, and optional reference fields.",
  "category-unavailable": "That interview category is unavailable.",
  "question-created": "Question saved as a draft.",
  "question-unavailable": "The question was not found.",
  "publication-updated": "Question publication status updated.",
};
const input = "mt-1 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm";
const button = "rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]";

export default async function AdminInterviewPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin();
  const { notice } = await searchParams;
  const [categories, questions] = await Promise.all([
    prisma.interviewCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.interviewQuestion.findMany({ orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { createdAt: "desc" }], include: { category: { select: { name: true } } } }),
  ]);
  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <Link href="/admin" className="text-sm font-semibold text-[var(--brand)]">← Admin</Link>
    <h1 className="mt-4 text-3xl font-semibold">Interview preparation content</h1>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Add reviewed question prompts, reference answers and sources. New content stays unpublished until you choose to publish it.</p>
    {notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{notices[notice] ?? "Interview content updated."}</p>}
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Add an interview question</h2><form action={createInterviewQuestion} className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium">Category<select className={input} name="categoryId" required>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="text-sm font-medium">Difficulty<select className={input} name="difficulty" defaultValue="medium"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label className="text-sm font-medium sm:col-span-2">Question prompt<textarea className={input} name="prompt" required minLength={10} maxLength={10000} rows={3} /></label>
      <label className="text-sm font-medium sm:col-span-2">Approved answer/reference notes<textarea className={input} name="referenceAnswer" maxLength={10000} rows={4} /></label>
      <label className="text-sm font-medium sm:col-span-2">Optional HTTPS reference URL<input className={input} name="referenceUrl" type="url" placeholder="https://..." maxLength={2048} /></label>
      <label className="text-sm font-medium">Display order<input className={input} name="sortOrder" type="number" min="0" max="9999" defaultValue="0" /></label>
      <button className={`${button} sm:col-span-2 sm:justify-self-start`}>Save draft</button>
    </form></section>
    <section className="mt-8"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-semibold">Question bank</h2><p className="mt-1 text-sm text-[var(--muted)]">{questions.length} question(s), including drafts.</p></div><Link href="/interview" className="text-sm font-semibold text-[var(--brand)] underline">View student library</Link></div>
      {questions.length === 0 ? <p className="mt-4 rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">No interview questions yet. The category structure is ready for real, reviewed content.</p> : <div className="mt-4 space-y-3">{questions.map((question) => <article id={`question-${question.id}`} key={question.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[var(--brand)]">{question.category.name} · {question.difficulty} · {question.isPublished ? "Published" : "Draft"}</p><h3 className="mt-2 font-semibold leading-6">{question.prompt}</h3></div><form action={toggleInterviewQuestionPublication}><input type="hidden" name="questionId" value={question.id} /><button className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--brand)]">{question.isPublished ? "Unpublish" : "Publish"}</button></form></div>{question.referenceAnswer && <details className="mt-4 rounded-xl bg-[#f4f6fa] p-4"><summary className="cursor-pointer text-sm font-semibold">Reference notes</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{question.referenceAnswer}</p></details>}{question.referenceUrl && <a href={question.referenceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-[var(--brand)] underline">Open reference</a>}</article>)}</div>}
    </section>
  </section></main>;
}
