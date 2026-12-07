import { z } from "zod";
import { AdminHeader } from "@/components/admin/admin-header";
import { PromoteAdminForm } from "@/components/admin/promote-admin-form";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

const searchSchema = z.string().trim().max(100);

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireAdmin();
  const params = await searchParams;
  const parsedQuery = searchSchema.safeParse(params.q ?? "");
  const query = parsedQuery.success ? parsedQuery.data : "";
  let users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: Date;
  }> | null = null;

  try {
    users = await prisma.user.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query } },
              { email: { contains: query } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
  } catch {
    // Keep the user-facing message safe and actionable.
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <AdminHeader name={user.name} />
      <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Administration</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Accounts</h1>
        <p className="mt-2 max-w-2xl leading-7 text-[var(--muted)]">Review student accounts and grant administrator access when needed. Role changes are recorded.</p>

        <form action="/admin/users" method="get" className="mt-7 flex max-w-xl gap-2">
          <label className="sr-only" htmlFor="account-search">Search accounts</label>
          <input id="account-search" name="q" type="search" maxLength={100} defaultValue={query} placeholder="Search by name or email" className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-white px-4 py-3 outline-none focus:border-[var(--brand)]" />
          <button type="submit" className="rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">Search</button>
        </form>

        {users === null ? (
          <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">Accounts could not be loaded. Please try again.</p>
        ) : users.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">No accounts match that search.</p>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm">
            <ul className="divide-y divide-[var(--border)]">
              {users.map((account) => (
                <li key={account.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{account.name}</p>
                    <p className="mt-1 truncate text-sm text-[var(--muted)]">{account.email}</p>
                    <p className="mt-2 text-xs text-[var(--muted)]">Joined {account.createdAt.toLocaleDateString()}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${account.role === "admin" ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-700"}`}>
                      {account.role === "admin" ? "Administrator" : "Student"}
                    </span>
                    {account.role === "student" && (
                      <PromoteAdminForm userId={account.id} userName={account.name} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {users.length === 100 && (
              <p className="border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--muted)]">Showing the 100 most recently created accounts. Search to narrow results.</p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
