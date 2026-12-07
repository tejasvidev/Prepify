import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl items-center px-5 py-12">
      <section className="w-full rounded-[28px] border border-[var(--border)] bg-white p-7 shadow-[0_24px_80px_-42px_rgba(38,58,112,0.28)] sm:p-10">
        <Link href="/" className="text-sm font-bold text-[var(--brand)]">← Prepify</Link>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-2 mb-8 text-sm leading-6 text-[var(--muted)]">Sign in to continue your preparation journey.</p>
        <AuthForm mode="sign-in" />
        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          New to Prepify? <Link href="/sign-up" className="font-semibold text-[var(--brand)]">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
