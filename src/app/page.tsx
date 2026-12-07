import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  BookOpenCheck,
  Braces,
  Compass,
  Layers3,
  Network,
  ShieldCheck,
} from "lucide-react";

const dimensions = [
  {
    icon: Braces,
    label: "Data structures & algorithms",
    note: "Reasoning across core problem patterns",
  },
  {
    icon: Activity,
    label: "Problem-solving consistency",
    note: "Practice cadence over time",
  },
  {
    icon: Layers3,
    label: "Coding practice depth",
    note: "Progress across difficulty levels",
  },
  {
    icon: Network,
    label: "Topic coverage breadth",
    note: "Evidence across the topic map",
  },
];

const preparationAreas = [
  "DSA",
  "DBMS",
  "Operating systems",
  "Computer networks",
  "Aptitude",
  "Interview preparation",
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-5 pb-8 pt-5 sm:px-8 lg:px-12">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
        <a href="#home" aria-label="Prepify home" className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-[14px] bg-[var(--brand)] text-white shadow-sm">
            <Compass aria-hidden="true" size={21} strokeWidth={2.2} />
          </span>
          <span className="text-[20px] font-bold tracking-[-0.04em]">prepify</span>
        </a>
        <nav aria-label="Account" className="flex items-center gap-4 text-sm font-semibold">
          <a href="/sign-in" className="text-[var(--muted)] hover:text-[var(--brand)]">Sign in</a>
          <a href="/sign-up" className="rounded-full bg-[var(--brand)] px-4 py-2 text-white hover:bg-[var(--brand-dark)]">Create account</a>
        </nav>
      </header>

      <section id="home" className="grid flex-1 items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
        <div className="max-w-[650px]">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[var(--mint)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.11em] text-[var(--mint-ink)]">
            <ShieldCheck aria-hidden="true" size={14} />
            Built around evidence, not guesswork
          </div>
          <h1 className="text-[clamp(3rem,6vw,5.25rem)] font-semibold leading-[1.01] tracking-[-0.065em]">
            Make your next
            <br />
            step <span className="text-[var(--brand)]">clear.</span>
          </h1>
          <p className="mt-6 max-w-[540px] text-lg leading-8 text-[var(--muted)]">
            Prepify brings your coding practice, learning and placement goals
            into one focused preparation journey, with recommendations you can
            understand.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold">
            <span className="inline-flex items-center gap-2 text-[var(--brand-dark)]">
              The foundation is in place
              <ArrowRight aria-hidden="true" size={16} />
            </span>
            <span className="text-[var(--muted)]">
              Student and admin workflows are being built phase by phase.
            </span>
          </div>

          <div className="mt-12 flex flex-wrap gap-2">
            {preparationAreas.map((area) => (
              <span
                key={area}
                className="rounded-full border border-[var(--border)] bg-white px-3.5 py-2 text-[13px] font-medium text-[#495467]"
              >
                {area}
              </span>
            ))}
          </div>
        </div>

        <section aria-labelledby="model-title" className="relative mx-auto w-full max-w-[560px]">
          <div className="absolute -right-3 -top-5 size-28 rounded-full bg-[#e8edff] blur-2xl" />
          <div className="relative overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_24px_80px_-42px_rgba(38,58,112,0.35)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.13em] text-[var(--brand)]">
                  Prepify&apos;s research model
                </p>
                <h2 id="model-title" className="mt-2 text-xl font-semibold tracking-[-0.035em]">
                  Four dimensions. One clear direction.
                </h2>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--brand)]">
                <BookOpenCheck aria-hidden="true" size={19} />
              </span>
            </div>

            <p className="mt-3 max-w-[420px] text-sm leading-6 text-[var(--muted)]">
              Each dimension stays distinct. Scores appear only when there is
              enough real activity to support them.
            </p>

            <ul className="mt-6 divide-y divide-[var(--border)]">
              {dimensions.map(({ icon: Icon, label, note }, index) => (
                <li key={label} className="flex items-center gap-3.5 py-4 first:pt-1 last:pb-1">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-[#f0f3ff] text-[var(--brand)]">
                    <Icon aria-hidden="true" size={18} strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="mt-0.5 block text-xs text-[var(--muted)]">{note}</span>
                  </span>
                  <span aria-label={`Dimension ${index + 1}`} className="text-xs font-semibold tabular-nums text-[#a0a9b8]">
                    0{index + 1}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-[18px] bg-[#f7f8fc] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Compass aria-hidden="true" size={16} className="text-[var(--brand)]" />
                  From activity to a learning roadmap
                </div>
                <ArrowDownRight aria-hidden="true" size={17} className="text-[var(--muted)]" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-[#566176]">
                <div className="rounded-xl border border-[var(--border)] bg-white px-2 py-3">Practice</div>
                <div className="rounded-xl border border-[var(--border)] bg-white px-2 py-3">Understand gaps</div>
                <div className="rounded-xl border border-[var(--border)] bg-white px-2 py-3">Plan next steps</div>
              </div>
            </div>
          </div>
          <p className="relative mt-3 text-center text-xs text-[var(--muted)]">
            No demo scores or simulated platform activity are shown.
          </p>
        </section>
      </section>

      <footer className="flex flex-col gap-2 border-t border-[var(--border)] pt-5 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
        <span>Prepify - Adaptive technical placement preparation</span>
        <span>Phase 7 - Interview and resume management</span>
      </footer>
    </main>
  );
}
