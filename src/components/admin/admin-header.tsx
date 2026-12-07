import Link from "next/link";
import { Activity, BookOpenText, ClipboardList, LayoutDashboard, Users } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Accounts", icon: Users },
  { href: "/admin/subjects", label: "Subjects", icon: BookOpenText },
  { href: "/admin/learning", label: "Learning catalog", icon: BookOpenText },
  { href: "/admin/assessments", label: "Assessments", icon: ClipboardList },
  { href: "/admin/interview", label: "Interview content", icon: BookOpenText },
  { href: "/admin/resources", label: "Resource review", icon: BookOpenText },
  { href: "/admin/operations", label: "Operations", icon: Activity },
  { href: "/admin/audit", label: "Audit log", icon: ClipboardList },
];

export function AdminHeader({ name }: { name: string }) {
  return (
    <header className="border-b border-[var(--border)] bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link href="/admin" className="text-xl font-bold tracking-tight">prepify <span className="font-medium text-[var(--muted)]">/ admin</span></Link>
          <div className="flex items-center gap-3 lg:hidden">
            <span className="max-w-32 truncate text-xs text-[var(--muted)]">{name}</span>
            <SignOutButton />
          </div>
        </div>
        <nav aria-label="Administrator" className="flex flex-wrap gap-1.5">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-[#4b5870] hover:bg-[#f2f4fa] hover:text-[var(--brand)]">
              <Icon aria-hidden="true" size={16} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <span className="max-w-40 truncate text-sm text-[var(--muted)]">{name}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
