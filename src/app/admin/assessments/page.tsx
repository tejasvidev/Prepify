import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { createAssessment, createAssessmentQuestion, toggleAssessmentPublication } from "./actions";

export const instant = false;

const notices: Record<string, string> = {
  "invalid-assessment": "Check the assessment fields and try again.",
  "quiz-needs-topic": "A topic quiz must be associated with an active learning topic.",
  "unexpected-topic": "Only topic quizzes can be associated with a learning topic.",
  "topic-unavailable": "That learning topic is unavailable.",
  "assessment-created": "Assessment draft created.",
  "invalid-question": "Check the question, four options, answer and explanation fields.",
  "assessment-locked": "Questions can only be added to an unpublished draft.",
  "aptitude-topic-required": "Choose an active aptitude topic for this question.",
  "unexpected-aptitude-topic": "Choose an aptitude topic only for aptitude assessments.",
  "mock-topic-required": "Assign every mock question to one subject or aptitude topic.",
  "question-created": "Question saved and assessment version updated.",
  "assessment-unavailable": "Assessment not found.",
  "assessment-empty": "Add at least one question before publishing.",
  "publication-updated": "Assessment publication status updated.",
};
const input = "mt-1 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm";
const button = "rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]";

export default async function AdminAssessmentsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin();
  const { notice } = await searchParams;
  const [topics, aptitudeCategories, assessments] = await Promise.all([
    prisma.learningTopic.findMany({
      where: { isActive: true, parentId: null, unit: { isActive: true, subject: { isActive: true } } },
      orderBy: [{ unit: { subject: { sortOrder: "asc" } } }, { title: "asc" }],
      select: { id: true, title: true, unit: { select: { title: true, subject: { select: { name: true } } } } },
    }),
    prisma.aptitudeCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { topics: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } }),
    prisma.assessment.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        learningTopic: { select: { title: true, unit: { select: { subject: { select: { name: true } } } } } },
        questions: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { aptitudeTopic: { select: { name: true, category: { select: { name: true } } } }, learningTopic: { select: { title: true, unit: { select: { subject: { select: { name: true } } } } } } } },
      },
    }),
  ]);
  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <Link href="/admin" className="text-sm font-semibold text-[var(--brand)]">← Admin</Link>
    <h1 className="mt-4 text-3xl font-semibold">Aptitude and assessments</h1>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Create aptitude practice, topic quizzes and full-length mocks. Questions are hidden from students until publication. Published content is locked so saved attempts keep a stable version.</p>
    {notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{notices[notice] ?? "Assessment operation completed."}</p>}
    <div className="mt-7 grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Create assessment draft</h2><form action={createAssessment} className="mt-4 grid gap-3">
        <label className="text-sm font-medium">Title<input className={input} name="title" required minLength={3} maxLength={200} /></label>
        <label className="text-sm font-medium">Type<select className={input} name="kind"><option value="APTITUDE">Aptitude practice</option><option value="QUIZ">Topic quiz</option><option value="MOCK">Full-length mock test</option></select></label>
        <label className="text-sm font-medium">Topic quiz topic (required for topic quizzes)<select className={input} name="learningTopicId"><option value="">Not applicable</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.unit.subject.name} / {topic.unit.title} / {topic.title}</option>)}</select></label>
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Duration in minutes (blank = untimed)<input className={input} name="durationMinutes" type="number" min="1" max="600" /></label><label className="text-sm font-medium">Question limit (blank = all questions)<input className={input} name="questionLimit" type="number" min="1" max="200" /></label></div>
        <label className="text-sm font-medium">Difficulty filter for selected questions<select className={input} name="difficultyFilter"><option value="any">All difficulties</option><option value="easy">Easy only</option><option value="medium">Medium only</option><option value="hard">Hard only</option></select></label>
        <label className="text-sm font-medium">Description<textarea className={input} name="description" maxLength={2000} rows={2} /></label>
        <label className="text-sm font-medium">Instructions<textarea className={input} name="instructions" maxLength={4000} rows={2} /></label>
        <button className={button}>Create draft</button>
      </form></section>
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Aptitude topic bank</h2><p className="mt-1 text-sm text-[var(--muted)]">Seeded categories and topic navigation. Add authored, reviewed questions to drafts below before publishing.</p><div className="mt-4 space-y-4">{aptitudeCategories.map((category) => <div key={category.id}><h3 className="font-semibold">{category.name}</h3><p className="mt-1 text-sm text-[var(--muted)]">{category.topics.map((topic) => topic.name).join(" · ") || "No topics yet"}</p></div>)}</div></section>
    </div>
    {assessments.filter((assessment) => !assessment.isPublished).length > 0 && <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Add a question to a draft</h2><form action={createAssessmentQuestion} className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium sm:col-span-2">Draft<select className={input} name="assessmentId" required>{assessments.filter((assessment) => !assessment.isPublished).map((assessment) => <option key={assessment.id} value={assessment.id}>{assessment.kind} — {assessment.title}</option>)}</select></label>
      <label className="text-sm font-medium">Aptitude topic (aptitude or mock question)<select className={input} name="aptitudeTopicId"><option value="">Not an aptitude question</option>{aptitudeCategories.flatMap((category) => category.topics.map((topic) => <option key={topic.id} value={topic.id}>{category.name} / {topic.name}</option>))}</select></label>
      <label className="text-sm font-medium">Subject topic (mock; quizzes inherit the assessment topic)<select className={input} name="learningTopicId"><option value="">Not a subject question</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.unit.subject.name} / {topic.unit.title} / {topic.title}</option>)}</select></label>
      <label className="text-sm font-medium sm:col-span-2">Question<textarea className={input} name="prompt" required minLength={5} maxLength={10000} rows={3} /></label>
      {(["A", "B", "C", "D"] as const).map((letter) => <label key={letter} className="text-sm font-medium">Option {letter}<input className={input} name={`option${letter}`} required maxLength={1000} /></label>)}
      <label className="text-sm font-medium">Correct option<select className={input} name="correctOption"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></label>
      <label className="text-sm font-medium">Difficulty<select className={input} name="difficulty" defaultValue="medium"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label className="text-sm font-medium sm:col-span-2">Explanation (shown after submission)<textarea className={input} name="explanation" maxLength={4000} rows={2} /></label>
      <p className="text-xs text-[var(--muted)] sm:col-span-2">Aptitude questions need an aptitude topic. Quiz questions inherit their quiz topic. Each mock question needs exactly one subject or aptitude topic.</p>
      <button className={`${button} sm:col-span-2 sm:justify-self-start`}>Save question</button>
    </form></section>}
    <section className="mt-7 space-y-4"><h2 className="text-xl font-semibold">Assessment drafts and published tests</h2>{assessments.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">No assessments yet. Create a draft above; no sample questions or results are fabricated.</p> : assessments.map((assessment) => <article id={`assessment-${assessment.id}`} key={assessment.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-[var(--brand)]">{assessment.kind} · v{assessment.contentVersion} · {assessment.questions.length} question(s)</p><h3 className="mt-1 text-lg font-semibold">{assessment.title}</h3>{assessment.description && <p className="mt-1 text-sm text-[var(--muted)]">{assessment.description}</p>}<p className="mt-1 text-xs text-[var(--muted)]">{assessment.learningTopic ? `${assessment.learningTopic.unit.subject.name} / ${assessment.learningTopic.title} · ` : ""}{assessment.durationMinutes ? `${assessment.durationMinutes} min` : "Untimed"}{assessment.questionLimit ? ` · Up to ${assessment.questionLimit} questions` : " · All questions"}{assessment.difficultyFilter ? ` · ${assessment.difficultyFilter} questions` : ""}</p></div><form action={toggleAssessmentPublication}><input type="hidden" name="assessmentId" value={assessment.id} /><button className={button}>{assessment.isPublished ? "Unpublish" : "Publish"}</button></form></div><ol className="mt-4 space-y-2 border-t border-[var(--border)] pt-3 text-sm">{assessment.questions.map((question, index) => <li key={question.id}><span className="font-medium">{index + 1}. {question.prompt}</span><span className="ml-2 text-xs text-[var(--muted)]">v{question.version} · {question.difficulty}{question.aptitudeTopic ? ` · ${question.aptitudeTopic.category.name}: ${question.aptitudeTopic.name}` : question.learningTopic ? ` · ${question.learningTopic.unit.subject.name}: ${question.learningTopic.title}` : ""}</span></li>)}</ol></article>)}</section>
  </section></main>;
}
