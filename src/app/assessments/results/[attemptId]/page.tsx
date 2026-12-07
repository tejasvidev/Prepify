import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStudent } from "@/lib/auth-guards";
import { assessmentItemSnapshotSchema } from "@/lib/assessment-snapshot";
import { prisma } from "@/lib/db/prisma";
import { submitAssessmentAttempt } from "../../actions";

export const instant = false;

export default async function AssessmentResultPage({ params, searchParams }: { params: Promise<{ attemptId: string }>; searchParams: Promise<{ notice?: string }> }) {
  const user = await requireStudent();
  const [{ attemptId }, { notice }] = await Promise.all([params, searchParams]);
  const attempt = await prisma.assessmentAttempt.findFirst({ where: { id: attemptId, userId: user.id }, include: { assessment: { select: { title: true, kind: true } }, items: true } });
  if (!attempt) notFound();
  if (attempt.status === "IN_PROGRESS" && (!attempt.expiresAt || attempt.expiresAt > new Date())) redirect(`/assessments/attempt/${attempt.id}`);
  const incompleteExpired = attempt.status === "IN_PROGRESS";
  const items = attempt.items.map((item) => ({ item, snapshot: assessmentItemSnapshotSchema.safeParse(item.snapshot) }));
  if (items.some(({ snapshot }) => !snapshot.success)) notFound();
  const groups = new Map<string, { total: number; correct: number }>();
  for (const { item, snapshot } of items) {
    if (!snapshot.success) continue;
    const topic = snapshot.data.aptitudeTopicName ? `${snapshot.data.aptitudeCategoryName}: ${snapshot.data.aptitudeTopicName}` : snapshot.data.learningTopicName ? `${snapshot.data.learningSubjectName}: ${snapshot.data.learningTopicName}` : "General";
    const group = groups.get(topic) ?? { total: 0, correct: 0 };
    group.total += 1;
    if (item.selectedOption === snapshot.data.correctOption) group.correct += 1;
    groups.set(topic, group);
  }
  const attempted = items.filter(({ item }) => item.selectedOption !== null).length;
  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5"><Link href="/assessments" className="text-xl font-bold">prepify</Link><SignOutButton /></div></header><section className="mx-auto max-w-4xl px-5 py-10"><Link href="/assessments" className="text-sm font-semibold text-[var(--brand)]">← Assessments</Link>{incompleteExpired ? <><h1 className="mt-4 text-3xl font-semibold">Time expired</h1><p className="mt-2 text-sm leading-6 text-[var(--muted)]">Finalize this attempt to calculate its result and unlock explanations.</p>{notice && <p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Your timer has ended.</p>}<form action={submitAssessmentAttempt} className="mt-5"><input type="hidden" name="attemptId" value={attempt.id} /><button className="rounded-full bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white">Finalize attempt</button></form></> : <><p className="mt-4 text-xs font-bold uppercase tracking-wide text-[var(--brand)]">{attempt.assessment.kind} · attempt {attempt.assessmentVersion === 1 ? "1" : "versioned content"}</p><h1 className="mt-1 text-3xl font-semibold">{attempt.assessment.title} — review</h1><div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Score</p><p className="mt-1 text-3xl font-semibold">{attempt.score}%</p></div><div className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Correct</p><p className="mt-1 text-3xl font-semibold">{attempt.correctCount} / {attempt.totalCount}</p></div><div className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Answered</p><p className="mt-1 text-3xl font-semibold">{attempted} / {attempt.totalCount}</p><p className="mt-1 text-xs text-[var(--muted)]">{attempt.elapsedSeconds ? `${Math.floor(attempt.elapsedSeconds / 60)}m ${attempt.elapsedSeconds % 60}s` : "Time unavailable"}</p></div></div>
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Performance by topic</h2><div className="mt-3 space-y-3">{[...groups.entries()].map(([topic, result]) => <div key={topic} className="flex flex-wrap justify-between gap-2 border-b border-[var(--border)] pb-3 last:border-0"><span>{topic}</span><span className="font-semibold">{result.correct}/{result.total} correct · {Math.round((result.correct / result.total) * 100)}%</span></div>)}</div>{[...groups.entries()].some(([, result]) => result.correct / result.total < 0.6) && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Review the topics below 60% before your next practice attempt. This is practice guidance, not a coding competency score.</p>}</section>
    <div className="mt-6 space-y-4">{items.map(({ item, snapshot }, index) => { if (!snapshot.success) return null; const question = snapshot.data; const correct = item.selectedOption === question.correctOption; return <article key={item.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Question {index + 1} · {correct ? "Correct" : item.selectedOption === null ? "Unanswered" : "Incorrect"}</p><h2 className="mt-2 font-semibold leading-7">{question.prompt}</h2><ul className="mt-4 space-y-2">{question.options.map((option, optionIndex) => <li key={optionIndex} className={`rounded-xl border p-3 text-sm ${optionIndex === question.correctOption ? "border-emerald-300 bg-emerald-50" : optionIndex === item.selectedOption ? "border-red-300 bg-red-50" : "border-[var(--border)]"}`}>{String.fromCharCode(65 + optionIndex)}. {option}{optionIndex === question.correctOption && <span className="ml-2 font-semibold text-emerald-800">Correct answer</span>}{optionIndex === item.selectedOption && !correct && <span className="ml-2 font-semibold text-red-800">Your answer</span>}</li>)}</ul>{question.explanation && <p className="mt-4 rounded-xl bg-[#f4f6fa] p-4 text-sm leading-6"><strong>Explanation:</strong> {question.explanation}</p>}</article>; })}</div><Link href="/assessments" className="mt-6 inline-flex rounded-full bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white">Back to practice</Link></>}</section></main>;
}
