import { AdminHeader } from "@/components/admin/admin-header";
import { SubjectCatalog } from "@/components/admin/subject-catalog";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function AdminSubjectsPage() {
  const user = await requireAdmin();
  let subjects:
    | Array<{
        id: string;
        slug: string;
        name: string;
        description: string | null;
        isActive: boolean;
        sortOrder: number;
      }>
    | null = null;

  try {
    subjects = await prisma.subject.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        isActive: true,
        sortOrder: true,
      },
    });
  } catch {
    // The runtime database role may not yet have access to this new table.
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <AdminHeader name={user.name} />
      <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Content management</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Subjects</h1>
        <p className="mb-8 mt-2 max-w-2xl leading-7 text-[var(--muted)]">Manage the top-level learning catalog. Changes are preserved in audit history; archiving keeps subjects available for historical references.</p>
        {subjects === null ? (
          <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            The subject catalog is not available to the application account yet. A table-specific database permission is required before it can be managed.
          </p>
        ) : (
          <SubjectCatalog subjects={subjects} />
        )}
      </section>
    </main>
  );
}
