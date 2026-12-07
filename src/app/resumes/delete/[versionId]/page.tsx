import Link from "next/link";
import { notFound } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { resumeVersionIdSchema } from "@/lib/resume-schema";
import { deleteResumeVersion } from "../../actions";

export const instant = false;

export default async function ConfirmDeleteResumeVersionPage({ params }: { params: Promise<{ versionId: string }> }) {
  const student = await requireStudent();
  const { versionId: rawId } = await params;
  const id = resumeVersionIdSchema.safeParse(rawId);
  if (!id.success) notFound();
  const version = await prisma.resumeVersion.findFirst({ where: { id: id.data, resume: { userId: student.id } }, include: { resume: { select: { label: true } } } });
  if (!version) notFound();
  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><SignOutButton /></div></header><section className="mx-auto max-w-3xl px-5 py-12"><Link href="/resumes" className="text-sm font-semibold text-[var(--brand)]">← Resume versions</Link><div className="mt-5 rounded-2xl border border-red-200 bg-white p-6"><p className="text-sm font-bold uppercase tracking-wide text-red-700">Confirm permanent deletion</p><h1 className="mt-2 text-2xl font-semibold">Delete version {version.versionNumber}?</h1><p className="mt-3 text-sm leading-6 text-[var(--muted)]">This will delete <strong>{version.originalFilename}</strong> from <strong>{version.resume.label}</strong> and remove its file from private storage. This action cannot be undone.</p><form action={deleteResumeVersion} className="mt-6 flex flex-wrap gap-3"><input type="hidden" name="versionId" value={version.id} /><button className="rounded-full bg-red-700 px-5 py-3 text-sm font-semibold text-white">Delete this version</button><Link href="/resumes" className="rounded-full border border-[var(--border)] px-5 py-3 text-sm font-semibold">Keep version</Link></form></div></section></main>;
}
