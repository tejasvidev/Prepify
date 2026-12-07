import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function AdminAuditPage() {
  const user = await requireAdmin();
  let events:
    | Array<{
        id: string;
        action: string;
        targetType: string;
        createdAt: Date;
        actorName: string | null;
      }>
    | null = null;

  try {
    const rows = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        targetType: true,
        createdAt: true,
        actorUser: { select: { name: true } },
      },
    });
    events = rows.map((event) => ({
      id: event.id,
      action: event.action,
      targetType: event.targetType,
      createdAt: event.createdAt,
      actorName: event.actorUser?.name ?? null,
    }));
  } catch {
    // Show a safe unavailable state rather than database details.
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <AdminHeader name={user.name} />
      <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Administration</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Audit log</h1>
        <p className="mb-8 mt-2 max-w-2xl leading-7 text-[var(--muted)]">A record of role and content changes. Sensitive details are kept out of this overview.</p>
        {events === null ? (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">Audit history could not be loaded. Please try again.</p>
        ) : events.length === 0 ? (
          <p className="rounded-2xl border border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">No administrative actions have been recorded yet.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm">
            <ul className="divide-y divide-[var(--border)]">
              {events.map((event) => (
                <li key={event.id} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold">{event.action.replaceAll(".", " ")}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">Target: {event.targetType} · Actor: {event.actorName ?? "System"}</p>
                  </div>
                  <time dateTime={event.createdAt.toISOString()} className="text-sm text-[var(--muted)]">{event.createdAt.toLocaleString()}</time>
                </li>
              ))}
            </ul>
            {events.length === 100 && <p className="border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--muted)]">Showing the 100 most recent audit records.</p>}
          </div>
        )}
      </section>
    </main>
  );
}
