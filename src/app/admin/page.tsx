import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { AdminHeader } from "@/components/admin/admin-header";

export const instant = false;

export default async function AdminPage() {
  const user = await requireAdmin();
  let summary:
    | {
        students: number;
        administrators: number;
        auditEvents: number;
        recentEvents: Array<{
          id: string;
          action: string;
          targetType: string;
          createdAt: Date;
          actorName: string | null;
        }>;
      }
    | null = null;

  try {
    const [students, administrators, auditEvents, recentEvents] = await Promise.all([
      prisma.user.count({ where: { role: "student" } }),
      prisma.user.count({ where: { role: "admin" } }),
      prisma.auditLog.count(),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          action: true,
          targetType: true,
          createdAt: true,
          actorUser: { select: { name: true } },
        },
      }),
    ]);
    summary = {
      students,
      administrators,
      auditEvents,
      recentEvents: recentEvents.map((event) => ({
        id: event.id,
        action: event.action,
        targetType: event.targetType,
        createdAt: event.createdAt,
        actorName: event.actorUser?.name ?? null,
      })),
    };
  } catch {
    // Render a safe connection state without exposing database diagnostics.
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <AdminHeader name={user.name} />
      <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Administration</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Overview</h1>
        <p className="mt-2 max-w-2xl leading-7 text-[var(--muted)]">Manage Prepify accounts and the subject catalog. Sensitive changes are recorded in the audit log.</p>

        {!summary ? (
          <p role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">The administration summary is temporarily unavailable. Please reload the page.</p>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Student accounts", value: summary.students },
                { label: "Administrators", value: summary.administrators },
                { label: "Recorded admin actions", value: summary.auditEvents },
              ].map(({ label, value }) => (
                <article key={label} className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
                  <p className="text-sm text-[var(--muted)]">{label}</p>
                  <p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p>
                </article>
              ))}
            </div>
            <Link href="/admin/competency" className="mt-6 inline-flex rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Configure competency weights</Link>
            <Link href="/admin/benchmarks" className="mt-6 ml-3 inline-flex rounded-full border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--brand)] hover:border-[var(--brand)]">Configure placement benchmarks</Link>
            <section className="mt-8 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7" aria-labelledby="recent-activity-title">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="recent-activity-title" className="text-lg font-semibold">Recent audit activity</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">Administrative changes recorded by Prepify.</p>
                </div>
                <a href="/admin/audit" className="text-sm font-semibold text-[var(--brand)] hover:underline">View all</a>
              </div>
              {summary.recentEvents.length === 0 ? (
                <p className="mt-6 rounded-xl bg-[#f7f8fc] p-4 text-sm text-[var(--muted)]">No administrative changes have been recorded yet.</p>
              ) : (
                <ul className="mt-5 divide-y divide-[var(--border)]">
                  {summary.recentEvents.map((event) => (
                    <li key={event.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <span className="font-medium">{event.action.replaceAll(".", " ")}</span>
                      <span className="text-[var(--muted)]">{event.actorName ?? "System"} · {event.targetType} · {event.createdAt.toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}
