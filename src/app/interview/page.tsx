import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { setInterviewPreparationStatus, toggleInterviewBookmark } from "./actions";

export const instant = false;

const statuses = [
  ["NOT_STARTED", "Not started"], ["IN_PROGRESS", "In progress"],
  ["PREPARED", "Prepared"], ["TO_REVISE", "To revise"],
] as const;

export default async function InterviewPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; difficulty?: string; bookmarked?: string; notice?: string }> }) {
  const student = await requireStudent();
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 120);
  const categoryId = (params.category ?? "").slice(0, 191);
  const difficulty = ["easy", "medium", "hard"].includes(params.difficulty ?? "") ? params.difficulty : "";
  const onlyBookmarked = params.bookmarked === "1";
  const [categories, questions, progressCounts] = await Promise.all([
    prisma.interviewCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.interviewQuestion.findMany({
      where: {
        isPublished: true,
        category: { isActive: true },
        ...(categoryId ? { categoryId } : {}),
        ...(difficulty ? { difficulty } : {}),
        ...(onlyBookmarked ? { bookmarks: { some: { userId: student.id } } } : {}),
        ...(query ? { OR: [{ prompt: { contains: query } }, { referenceAnswer: { contains: query } }] } : {}),
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: { select: { name: true } },
        progress: { where: { userId: student.id }, select: { status: true } },
        bookmarks: { where: { userId: student.id }, select: { questionId: true } },
      },
    }),
    prisma.interviewQuestionProgress.groupBy({ by: ["status"], where: { userId: student.id }, _count: { _all: true } }),
  ]);
  const preparedCount = progressCounts.find((item) => item.status === "PREPARED")?._count._all ?? 0;
  const reviseCount = progressCounts.find((item) => item.status === "TO_REVISE")?._count._all ?? 0;
  const noticeText: Record<string, string> = { "status-saved": "Your preparation status was saved.", "bookmark-updated": "Your saved questions were updated.", "question-unavailable": "That question is no longer available.", "invalid-status": "Choose a valid preparation status." };
  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><nav className="flex items-center gap-4"><Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Dashboard</Link><SignOutButton /></nav></div></header><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Interview preparation</p><h1 className="mt-3 text-3xl font-semibold">Practice at your pace</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Browse technical, project, HR and behavioral questions. Save questions, reveal approved reference notes, and track what to prepare or revisit. Prepify does not score spoken answers.</p>{params.notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{noticeText[params.notice] ?? "Your update was saved."}</p>}
    <div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Marked prepared</p><p className="mt-1 text-2xl font-semibold">{preparedCount}</p></div><div className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">To revise</p><p className="mt-1 text-2xl font-semibold">{reviseCount}</p></div></div>
    <form method="get" className="mt-7 grid gap-3 rounded-2xl border border-[var(--border)] bg-white p-4 sm:grid-cols-4"><label className="text-sm font-medium sm:col-span-2">Search question or reference<input name="q" defaultValue={query} maxLength={120} className="mt-1 w-full rounded-xl border border-[var(--border)] px-3 py-2 text-sm" /></label><label className="text-sm font-medium">Category<select name="category" defaultValue={categoryId} className="mt-1 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm"><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label className="text-sm font-medium">Difficulty<select name="difficulty" defaultValue={difficulty} className="mt-1 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm"><option value="">All difficulties</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label><label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="bookmarked" value="1" defaultChecked={onlyBookmarked} className="accent-[var(--brand)]" />Show saved questions only</label><button className="rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white">Apply filters</button></form>
    <section className="mt-8"><h2 className="text-xl font-semibold">Question library</h2>{questions.length === 0 ? <p className="mt-4 rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">{onlyBookmarked ? "No saved questions match these filters." : "No published questions match these filters yet."}</p> : <div className="mt-4 space-y-4">{questions.map((question) => { const status = question.progress[0]?.status ?? "NOT_STARTED"; const bookmarked = question.bookmarks.length > 0; return <article key={question.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[var(--brand)]">{question.category.name} · {question.difficulty}</p><h3 className="mt-2 font-semibold leading-7">{question.prompt}</h3></div><form action={toggleInterviewBookmark}><input type="hidden" name="questionId" value={question.id} /><button className="rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--brand)]">{bookmarked ? "Remove saved question" : "Save question"}</button></form></div>{(question.referenceAnswer || question.referenceUrl) && <details className="mt-4 rounded-xl bg-[#f4f6fa] p-4"><summary className="cursor-pointer text-sm font-semibold">Approved answer and reference material</summary>{question.referenceAnswer && <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{question.referenceAnswer}</p>}{question.referenceUrl && <a href={question.referenceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-[var(--brand)] underline">Open reference resource</a>}</details>}<div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4"><span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">My preparation</span>{statuses.map(([value, label]) => <form action={setInterviewPreparationStatus} key={value}><input type="hidden" name="questionId" value={question.id} /><input type="hidden" name="status" value={value} /><button aria-pressed={status === value} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === value ? "bg-[var(--brand)] text-white" : "border border-[var(--border)] text-[var(--muted)]"}`}>{label}</button></form>)}</div></article>; })}</div>}</section>
  </section></main>;
}
