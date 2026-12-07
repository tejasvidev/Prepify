"use client";

import { useActionState } from "react";
import {
  createSubject,
  toggleSubjectArchive,
  updateSubject,
  type SubjectActionState,
} from "@/app/admin/subjects/actions";

type SubjectRecord = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
};

const initialState: SubjectActionState = {};

function SubjectEditor({ subject }: { subject?: SubjectRecord }) {
  const action = subject ? updateSubject : createSubject;
  const [state, formAction, isPending] = useActionState<SubjectActionState, FormData>(
    action,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {subject && <input type="hidden" name="subjectId" value={subject.id} />}
      <div>
        <label htmlFor={subject ? `name-${subject.id}` : "new-name"} className="block text-sm font-semibold">Subject name</label>
        <input id={subject ? `name-${subject.id}` : "new-name"} name="name" required minLength={2} maxLength={120} defaultValue={subject?.name ?? ""} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
        {state.fieldErrors?.name && <p role="alert" className="mt-1 text-xs text-red-700">{state.fieldErrors.name}</p>}
      </div>
      <div>
        <label htmlFor={subject ? `description-${subject.id}` : "new-description"} className="block text-sm font-semibold">Description <span className="font-normal text-[var(--muted)]">(optional)</span></label>
        <textarea id={subject ? `description-${subject.id}` : "new-description"} name="description" rows={2} maxLength={1000} defaultValue={subject?.description ?? ""} className="mt-2 w-full resize-y rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
        {state.fieldErrors?.description && <p role="alert" className="mt-1 text-xs text-red-700">{state.fieldErrors.description}</p>}
      </div>
      <div>
        <label htmlFor={subject ? `sort-${subject.id}` : "new-sort"} className="block text-sm font-semibold">Display order</label>
        <input id={subject ? `sort-${subject.id}` : "new-sort"} name="sortOrder" type="number" min={0} max={9999} step={1} required defaultValue={subject?.sortOrder ?? 0} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
        {state.fieldErrors?.sortOrder && <p role="alert" className="mt-1 text-xs text-red-700">{state.fieldErrors.sortOrder}</p>}
      </div>
      {state.formError && <p role="alert" className="text-sm text-red-700">{state.formError}</p>}
      {state.successMessage && <p role="status" className="text-sm text-emerald-700">{state.successMessage}</p>}
      <button type="submit" disabled={isPending} className="rounded-full bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-dark)] disabled:opacity-60">
        {isPending ? "Saving…" : subject ? "Save changes" : "Add subject"}
      </button>
    </form>
  );
}

function SubjectStatusForm({ subject }: { subject: SubjectRecord }) {
  const [state, formAction, isPending] = useActionState<SubjectActionState, FormData>(
    toggleSubjectArchive,
    initialState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        const action = subject.isActive ? "Archive" : "Restore";
        if (!window.confirm(`${action} ${subject.name}? ${subject.isActive ? "It will no longer be listed as an active subject." : "It will become active again."}`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="subjectId" value={subject.id} />
      <button type="submit" disabled={isPending} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[#4b5870] hover:bg-[#f7f8fc] disabled:opacity-60">
        {isPending ? "Updating…" : subject.isActive ? "Archive" : "Restore"}
      </button>
      {state.formError && <span role="alert" className="mt-2 block text-xs text-red-700">{state.formError}</span>}
      {state.successMessage && <span role="status" className="mt-2 block text-xs text-emerald-700">{state.successMessage}</span>}
    </form>
  );
}

export function SubjectCatalog({ subjects }: { subjects: SubjectRecord[] }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6" aria-labelledby="add-subject-heading">
        <h2 id="add-subject-heading" className="text-lg font-semibold">Add a subject</h2>
        <p className="mb-5 mt-1 text-sm text-[var(--muted)]">Subjects are the top level of Prepify’s learning catalog.</p>
        <SubjectEditor />
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6" aria-labelledby="subjects-heading">
        <h2 id="subjects-heading" className="text-lg font-semibold">Subject catalog</h2>
        <p className="mb-5 mt-1 text-sm text-[var(--muted)]">{subjects.length} subjects · archived items remain available for history.</p>
        {subjects.length === 0 ? (
          <p className="rounded-xl bg-[#f7f8fc] p-4 text-sm text-[var(--muted)]">No subjects are available yet.</p>
        ) : (
          <ul className="space-y-4">
            {subjects.map((subject) => (
              <li key={subject.id} className="rounded-xl border border-[var(--border)] p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${subject.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                    {subject.isActive ? "Active" : "Archived"}
                  </span>
                  <SubjectStatusForm subject={subject} />
                </div>
                <SubjectEditor subject={subject} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
