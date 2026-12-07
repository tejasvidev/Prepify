import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { createLearningResource, createLearningTopic, createLearningUnit, createTopicPrerequisite, toggleLearningRecord, updateTopicDimension } from "@/app/admin/learning/actions";
import { dimensionLabels, dimensions } from "@/lib/competency/schema";

export const instant = false;

const noticeText: Record<string, string> = {
  "unit-created": "Unit added.", "topic-created": "Topic added.", "resource-created": "Resource added.", "prerequisite-created": "Prerequisite saved.", "status-updated": "Catalog status updated.", "dimension-updated": "Topic competency mapping saved.", "invalid-topic-dimension": "Choose a valid competency dimension and topic.",
  "invalid-unit": "Review the unit fields and choose an active unit.", "invalid-topic": "Review the topic fields and choose an active topic.", "invalid-parent": "Choose a parent topic in the selected unit.", "invalid-subject": "Choose an active subject.", "invalid-prerequisite": "Choose two different active topics from the same unit.", "prerequisite-cycle": "That prerequisite would create a cycle.", "prerequisite-exists": "The prerequisite could not be added; it may already exist.", "unit-conflict": "The unit could not be added. Check for duplicate titles.", "topic-conflict": "The topic could not be added. Check for duplicate titles.", "resource-error": "The resource could not be added. Check the link and topic.", "record-error": "The catalog record could not be updated.", "invalid-resource": "Review the resource fields and try again.",
};

const inputClass = "mt-1 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm";
const buttonClass = "rounded-full bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]";

function StatusControl({ type, id, isActive }: { type: string; id: string; isActive: boolean }) {
  return <form action={toggleLearningRecord} className="inline-flex">
    <input type="hidden" name="type" value={type} /><input type="hidden" name="recordId" value={id} />
    <button className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold">{isActive ? "Archive" : "Restore"}</button>
  </form>;
}

function DimensionControl({ topicId, dimension }: { topicId: string; dimension: (typeof dimensions)[number] | null }) {
  return <form action={updateTopicDimension} className="inline-flex items-center gap-2"><input type="hidden" name="topicId" value={topicId} /><label className="sr-only" htmlFor={`dimension-${topicId}`}>Roadmap competency dimension</label><select id={`dimension-${topicId}`} className="max-w-52 rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs" name="competencyDimension" defaultValue={dimension ?? ""}><option value="">No competency mapping</option>{dimensions.map((value) => <option key={value} value={value}>{dimensionLabels[value]}</option>)}</select><button className="rounded-full border border-[var(--border)] px-2 py-1 text-xs font-semibold">Save mapping</button></form>;
}

export default async function AdminLearningPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin(); const { notice } = await searchParams;
  const subjects = await prisma.subject.findMany({
    where: { slug: { in: ["dsa", "dbms", "operating-systems", "computer-networks"] } },
    orderBy: { sortOrder: "asc" },
    include: {
      units: {
        orderBy: { sortOrder: "asc" },
        include: {
          topics: {
            where: { parentId: null },
            orderBy: { sortOrder: "asc" },
            include: {
              children: { orderBy: { sortOrder: "asc" }, include: { resources: { orderBy: { title: "asc" } } } },
              resources: { orderBy: { title: "asc" } },
              prerequisites: { include: { prerequisite: { select: { title: true } } } },
            },
          },
        },
      },
    },
  });
  const units = subjects.flatMap((subject) => subject.units.filter((unit) => unit.isActive).map((unit) => ({ ...unit, subjectName: subject.name })));
  const topics = units.flatMap((unit) => unit.topics.filter((topic) => topic.isActive).flatMap((topic) => [
    { id: topic.id, title: topic.title, unitTitle: unit.title, subjectName: unit.subjectName },
    ...topic.children.filter((child) => child.isActive).map((child) => ({ id: child.id, title: `${topic.title} / ${child.title}`, unitTitle: unit.title, subjectName: unit.subjectName })),
  ]));
  const topLevelTopics = units.flatMap((unit) => unit.topics.filter((topic) => topic.isActive).map((topic) => ({ id: topic.id, title: topic.title, unitTitle: unit.title, subjectName: unit.subjectName })));
  const subjectsActive = subjects.filter((subject) => subject.isActive);

  return <main className="min-h-screen bg-[#f7f8fc]"><AdminHeader name={admin.name} /><section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Content management</p><h1 className="mt-3 text-3xl font-semibold tracking-tight">Learning catalog</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">Manage units, topics and subtopics, prerequisites, and curated resource links for DSA, DBMS, OS, and Computer Networks.</p></div><Link href="/learn" className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--brand)]">View student catalog</Link></div>
    {notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{noticeText[notice] ?? "The request could not be completed."}</p>}
    <div className="mt-8 grid gap-5 xl:grid-cols-2">
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Add a unit</h2><form action={createLearningUnit} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Subject<select className={inputClass} name="subjectId" required>{subjectsActive.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label className="text-sm font-medium">Display order<input className={inputClass} name="sortOrder" type="number" min="0" max="9999" defaultValue="0" /></label><label className="text-sm font-medium sm:col-span-2">Unit title<input className={inputClass} name="title" required maxLength={160} /></label><label className="text-sm font-medium sm:col-span-2">Description<textarea className={inputClass} name="description" maxLength={2000} rows={2} /></label><button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Add unit</button></form></section>
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Add a topic or subtopic</h2><form action={createLearningTopic} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium sm:col-span-2">Unit<select className={inputClass} name="unitId" required>{units.map((u) => <option key={u.id} value={u.id}>{u.subjectName} / {u.title}</option>)}</select></label><label className="text-sm font-medium sm:col-span-2">Parent topic (optional)<select className={inputClass} name="parentId"><option value="">Top-level topic</option>{topLevelTopics.map((t) => <option key={t.id} value={t.id}>{t.subjectName} / {t.unitTitle} / {t.title}</option>)}</select></label><label className="text-sm font-medium">Topic title<input className={inputClass} name="title" required maxLength={160} /></label><label className="text-sm font-medium">Display order<input className={inputClass} name="sortOrder" type="number" min="0" max="9999" defaultValue="0" /></label><label className="text-sm font-medium sm:col-span-2">Competency dimension<select className={inputClass} name="competencyDimension"><option value="">Not mapped</option>{dimensions.map((dimension) => <option key={dimension} value={dimension}>{dimensionLabels[dimension]}</option>)}</select></label><label className="text-sm font-medium sm:col-span-2">Description<textarea className={inputClass} name="description" maxLength={2000} rows={2} /></label><button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Add topic</button></form></section>
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Add a resource or practice link</h2><form action={createLearningResource} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium sm:col-span-2">Topic<select className={inputClass} name="topicId" required>{topics.map((t) => <option key={t.id} value={t.id}>{t.subjectName} / {t.unitTitle} / {t.title}</option>)}</select></label><label className="text-sm font-medium sm:col-span-2">Title<input className={inputClass} name="title" required maxLength={200} /></label><label className="text-sm font-medium sm:col-span-2">HTTPS URL<input className={inputClass} name="url" type="url" placeholder="https://..." required maxLength={2048} /></label><label className="text-sm font-medium">Type<select className={inputClass} name="kind"><option value="article">Article</option><option value="video">Video</option><option value="notes">Notes</option><option value="external_problem">External coding problem</option></select></label><label className="text-sm font-medium">Difficulty<select className={inputClass} name="difficulty"><option value="">Not specified</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label><label className="text-sm font-medium sm:col-span-2">Description<textarea className={inputClass} name="description" maxLength={2000} rows={2} /></label><button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Add resource</button></form></section>
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Set a topic prerequisite</h2><p className="mt-1 text-sm text-[var(--muted)]">Prerequisites stay within the same unit. Cycles are rejected.</p><form action={createTopicPrerequisite} className="mt-4 space-y-3"><label className="block text-sm font-medium">Topic that has a prerequisite<select className={inputClass} name="topicId" required>{topics.map((t) => <option key={t.id} value={t.id}>{t.subjectName} / {t.unitTitle} / {t.title}</option>)}</select></label><label className="block text-sm font-medium">Required topic<select className={inputClass} name="prerequisiteId" required>{topics.map((t) => <option key={t.id} value={t.id}>{t.subjectName} / {t.unitTitle} / {t.title}</option>)}</select></label><button className={buttonClass}>Save prerequisite</button></form></section>
    </div>
    <section className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Catalog records</h2><p className="mt-1 text-sm text-[var(--muted)]">Map topics to research dimensions explicitly. Roadmap generation ignores unmapped topics.</p><div className="mt-4 space-y-5">{subjects.map((subject) => <div key={subject.id}><h3 className="font-semibold">{subject.name}{!subject.isActive && <span className="ml-2 text-xs text-amber-700">Archived subject</span>}</h3>{subject.units.length === 0 ? <p className="mt-2 text-sm text-[var(--muted)]">No units added.</p> : <ul className="mt-2 space-y-3">{subject.units.map((unit) => <li key={unit.id} className="rounded-xl border border-[var(--border)] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{unit.title}</strong><StatusControl type="unit" id={unit.id} isActive={unit.isActive} /></div>{unit.topics.length > 0 && <ul className="mt-2 space-y-2 border-l border-[var(--border)] pl-4">{unit.topics.map((topic) => <li key={topic.id}><div className="flex flex-wrap items-center justify-between gap-2"><span>{topic.title}{topic.prerequisites.length > 0 && <small className="ml-2 text-[var(--muted)]">requires {topic.prerequisites.map((p) => p.prerequisite.title).join(", ")}</small>}</span><DimensionControl topicId={topic.id} dimension={topic.competencyDimension} /><StatusControl type="topic" id={topic.id} isActive={topic.isActive} /></div>{topic.children.map((child) => <div key={child.id} className="ml-4 mt-1 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--muted)]"><span>↳ {child.title}</span><DimensionControl topicId={child.id} dimension={child.competencyDimension} /><StatusControl type="topic" id={child.id} isActive={child.isActive} /></div>)}{[...topic.resources, ...topic.children.flatMap((child) => child.resources)].map((resource) => <div key={resource.id} className="ml-4 mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span>{resource.title} <span className="text-xs text-[var(--muted)]">({resource.kind})</span></span><StatusControl type="resource" id={resource.id} isActive={resource.isActive} /></div>)}</li>)}</ul>}</li>)}</ul>}</div>)}</div></section>
  </section></main>;
}
