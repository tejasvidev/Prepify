import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStudent } from "@/lib/auth-guards";
import { externalPracticeProblems } from "@/lib/practice-problems";

export const instant = false;

export default async function CodingPracticePage() {
  await requireStudent();
  return <main className="min-h-screen bg-[#f7f8fc]"><header className="border-b border-[var(--border)] bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/dashboard" className="text-xl font-bold">prepify</Link><nav className="flex items-center gap-4"><Link href="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Dashboard</Link><SignOutButton /></nav></div></header>
    <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><p className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--brand)]">External coding practice</p><h1 className="mt-3 text-3xl font-semibold">Choose a problem to practice</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">These curated starter problems open on their original platforms. Solve and submit there; Prepify does not host a code editor or track your submissions from these links.</p>
      <nav aria-label="Practice platforms" className="mt-6 flex flex-wrap gap-2">{Object.keys(externalPracticeProblems).map((platform) => <a key={platform} href={`#${platform.toLowerCase()}`} className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--brand)]">{platform}</a>)}</nav>
      <div className="mt-8 space-y-7">{Object.entries(externalPracticeProblems).map(([platform, problems]) => <section id={platform.toLowerCase()} key={platform} className="scroll-mt-6 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-xl font-semibold">{platform}</h2><span className="text-sm text-[var(--muted)]">{problems.length} starter problems</span></div><ol className="mt-4 divide-y divide-[var(--border)]">{problems.map((problem) => <li key={problem.url} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><a href={problem.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--brand)] underline decoration-[var(--border)] underline-offset-4 hover:decoration-[var(--brand)]">{problem.title}<span className="sr-only"> (opens on {platform})</span></a><p className="mt-1 text-sm text-[var(--muted)]">{problem.topic}</p></div><span className="rounded-full bg-[#f7f8fc] px-3 py-1 text-xs font-semibold text-[var(--muted)]">{problem.difficulty}</span></li>)}</ol></section>)}</div>
      <p className="mt-7 text-xs leading-5 text-[var(--muted)]">External platforms control availability, sign-in requirements, and problem content. The list is a static starter catalog maintained by Prepify.</p>
    </section></main>;
}
