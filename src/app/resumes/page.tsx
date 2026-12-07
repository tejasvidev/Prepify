import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStudent } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { uploadResumeVersion, updateResumeMetadata } from "./actions";

export const instant = false;

const input = "mt-1 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm";
const button = "rounded-full bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]";
const notices: Record<string, string> = {
  "invalid-metadata": "Check the resume label and metadata fields.",
  "file-required": "Choose a PDF or DOCX resume file.",
  "file-too-large": "The file exceeds the 10 MB limit.",
  "unsupported-file": "The file content must be a valid PDF or DOCX document.",
  "storage-error": "Private file storage is unavailable. Try again later.",
  "upload-failed": "The upload could not be saved. Try again.",
  "upload-complete": "Resume version uploaded and saved.",
  "metadata-updated": "Resume details updated.",
  "resume-unavailable": "That resume record is unavailable.",
  "version-deleted": "Resume version deleted.",
};

function sizeLabel(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default async function ResumesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const student = await requireStudent();
  const [{ notice }, resumes] = await Promise.all([
    searchParams,
    prisma.resume.findMany({ where: { userId: student.id }, orderBy: { updatedAt: "desc" }, include: { versions: { orderBy: { versionNumber: "desc" } } } }),
  ]);
  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><nav className="flex items-center gap-4"><Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Dashboard</Link><SignOutButton /></nav></div></header><section className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">Private resume storage</p><h1 className="mt-3 text-3xl font-semibold">Your resume versions</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Upload PDF or DOCX files up to 10 MB. Files are stored outside the public web folder. Only your account can list or download them. Prepify does not build or score resumes.</p>{notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{notices[notice] ?? "Resume operation completed."}</p>}
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="text-lg font-semibold">Add a resume</h2><form action={uploadResumeVersion} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Label<input className={input} name="label" required minLength={2} maxLength={120} placeholder="General resume" /></label><label className="text-sm font-medium">Target role or application (optional)<input className={input} name="targetRole" maxLength={160} placeholder="Backend engineering internship" /></label><label className="text-sm font-medium sm:col-span-2">PDF or DOCX file<input className={input} name="file" type="file" accept=".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required /></label><label className="text-sm font-medium sm:col-span-2">Version notes (optional)<textarea className={input} name="notes" maxLength={500} rows={2} placeholder="Updated projects section" /></label><p className="text-xs text-[var(--muted)] sm:col-span-2">Maximum file size: 10 MB. File content and type are checked on the server.</p><button className={`${button} sm:col-span-2 sm:justify-self-start`}>Upload private file</button></form></section>
    <section className="mt-8"><h2 className="text-xl font-semibold">Saved resumes</h2>{resumes.length === 0 ? <p className="mt-4 rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">You have not uploaded a resume yet.</p> : <div className="mt-4 space-y-5">{resumes.map((resume) => <article id={`resume-${resume.id}`} key={resume.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><h3 className="text-lg font-semibold">{resume.label}</h3>{resume.targetRole && <p className="mt-1 text-sm text-[var(--muted)]">Target: {resume.targetRole}</p>}<form action={updateResumeMetadata} className="mt-4 grid gap-3 rounded-xl bg-[#f7f8fc] p-4 sm:grid-cols-2"><input type="hidden" name="resumeId" value={resume.id} /><label className="text-sm font-medium">Rename label<input className={input} name="label" defaultValue={resume.label} required minLength={2} maxLength={120} /></label><label className="text-sm font-medium">Target role<input className={input} name="targetRole" defaultValue={resume.targetRole ?? ""} maxLength={160} /></label><button className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--brand)] sm:col-span-2 sm:justify-self-start">Update details</button></form>
      <div className="mt-5 space-y-3">{resume.versions.length === 0 ? <p className="text-sm text-[var(--muted)]">No file versions remain.</p> : resume.versions.map((version, index) => <div key={version.id} className="rounded-xl border border-[var(--border)] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[var(--brand)]">Version {version.versionNumber}{index === 0 ? " · Latest" : ""}</p><p className="mt-1 font-medium">{version.originalFilename}</p><p className="mt-1 text-xs text-[var(--muted)]">{version.mimeType === "application/pdf" ? "PDF" : "DOCX"} · {sizeLabel(version.sizeBytes)} · Uploaded {version.uploadedAt.toLocaleString()}</p>{version.notes && <p className="mt-2 text-sm text-[var(--muted)]">{version.notes}</p>}</div><div className="flex flex-wrap gap-2"><a href={`/api/resumes/${version.id}`} className="rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--brand)]">Download</a><Link href={`/resumes/delete/${version.id}`} className="rounded-full border border-red-200 px-3 py-2 text-sm font-semibold text-red-700">Delete version</Link></div></div></div>)}</div>
      {resume.versions.length > 0 && <form action={uploadResumeVersion} className="mt-5 grid gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-2"><input type="hidden" name="resumeId" value={resume.id} /><input type="hidden" name="label" value={resume.label} /><input type="hidden" name="targetRole" value={resume.targetRole ?? ""} /><label className="text-sm font-medium sm:col-span-2">Upload a new version<input className={input} name="file" type="file" accept=".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required /></label><label className="text-sm font-medium sm:col-span-2">Version notes (optional)<textarea className={input} name="notes" maxLength={500} rows={2} /></label><button className={`${button} sm:col-span-2 sm:justify-self-start`}>Upload next version</button></form>}</article>)}</div>}</section>
  </section></main>;
}
