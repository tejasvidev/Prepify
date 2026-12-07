"use client";

import { deactivateBenchmarkVersion } from "@/app/admin/benchmarks/actions";

export function BenchmarkVersionDeactivation({ id, label }: { id: string; label: string }) {
  return <form action={deactivateBenchmarkVersion} onSubmit={(event) => {
    if (!window.confirm(`Deactivate ${label}? Learners in this tier will no longer get a current benchmark comparison until a new version is activated.`)) event.preventDefault();
  }}><input type="hidden" name="benchmarkVersionId" value={id} /><button className="rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold" aria-label={`Deactivate ${label}`}>Deactivate</button></form>;
}
