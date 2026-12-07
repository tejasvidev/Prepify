"use client";

import { useActionState } from "react";
import {
  placementGoals,
  type PlacementGoal,
} from "@/lib/student-profile-schema";
import {
  saveStudentProfile,
  type OnboardingActionState,
} from "@/app/onboarding/actions";

type StudentProfileFormProps = {
  initialValues?: {
    institution: string;
    discipline: string;
    graduationYear: number | null;
    placementGoal: PlacementGoal | null;
  };
};

const emptyState: OnboardingActionState = {};

export function StudentProfileForm({ initialValues }: StudentProfileFormProps) {
  const [state, formAction, isPending] = useActionState<
    OnboardingActionState,
    FormData
  >(
    saveStudentProfile,
    emptyState,
  );

  return (
    <form action={formAction} noValidate className="space-y-6">
      {state.formError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.formError}
        </p>
      )}
      <div>
        <label htmlFor="institution" className="block text-sm font-semibold">
          Institution
        </label>
        <input
          id="institution"
          name="institution"
          type="text"
          autoComplete="organization"
          required
          minLength={2}
          maxLength={255}
          defaultValue={initialValues?.institution ?? ""}
          aria-invalid={Boolean(state.errors?.institution)}
          aria-describedby={state.errors?.institution ? "institution-error" : undefined}
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
        />
        {state.errors?.institution && (
          <p id="institution-error" role="alert" className="mt-2 text-sm text-red-700">
            {state.errors.institution}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="discipline" className="block text-sm font-semibold">
          Branch or discipline
        </label>
        <input
          id="discipline"
          name="discipline"
          type="text"
          required
          minLength={2}
          maxLength={255}
          placeholder="For example, Computer Science"
          defaultValue={initialValues?.discipline ?? ""}
          aria-invalid={Boolean(state.errors?.discipline)}
          aria-describedby={state.errors?.discipline ? "discipline-error" : undefined}
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
        />
        {state.errors?.discipline && (
          <p id="discipline-error" role="alert" className="mt-2 text-sm text-red-700">
            {state.errors.discipline}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="graduationYear" className="block text-sm font-semibold">
          Graduation year
        </label>
        <input
          id="graduationYear"
          name="graduationYear"
          type="number"
          inputMode="numeric"
          required
          min={1950}
          max={new Date().getFullYear() + 10}
          step={1}
          defaultValue={initialValues?.graduationYear ?? ""}
          aria-invalid={Boolean(state.errors?.graduationYear)}
          aria-describedby={state.errors?.graduationYear ? "graduation-year-error" : undefined}
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
        />
        {state.errors?.graduationYear && (
          <p id="graduation-year-error" role="alert" className="mt-2 text-sm text-red-700">
            {state.errors.graduationYear}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="placementGoal" className="block text-sm font-semibold">
          Placement goal
        </label>
        <select
          id="placementGoal"
          name="placementGoal"
          required
          defaultValue={initialValues?.placementGoal ?? ""}
          aria-invalid={Boolean(state.errors?.placementGoal)}
          aria-describedby={state.errors?.placementGoal ? "placement-goal-error" : undefined}
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
        >
          <option value="" disabled>
            Choose a placement goal
          </option>
          {placementGoals.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {state.errors?.placementGoal && (
          <p id="placement-goal-error" role="alert" className="mt-2 text-sm text-red-700">
            {state.errors.placementGoal}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-xl bg-[var(--brand)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--brand-dark)] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {isPending ? "Saving profile…" : "Save and continue"}
      </button>
    </form>
  );
}
