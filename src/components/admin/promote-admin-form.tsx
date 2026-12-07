"use client";

import { useActionState } from "react";
import {
  promoteStudentToAdmin,
  type RoleActionState,
} from "@/app/admin/users/actions";

const initialState: RoleActionState = {};

export function PromoteAdminForm({ userId, userName }: { userId: string; userName: string }) {
  const [state, formAction, isPending] = useActionState(
    promoteStudentToAdmin,
    initialState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(`Grant administrator access to ${userName}? This gives the account access to administrative tools.`)) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-start gap-2 sm:items-end"
    >
      <input type="hidden" name="userId" value={userId} />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
      >
        {isPending ? "Updating…" : "Grant admin access"}
      </button>
      {state.formError && <span role="alert" className="max-w-52 text-xs text-red-700">{state.formError}</span>}
      {state.successMessage && <span role="status" className="text-xs text-emerald-700">{state.successMessage}</span>}
    </form>
  );
}
