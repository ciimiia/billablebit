"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import Avatar from "@/components/Avatar";
import BrandWordmark from "@/components/BrandWordmark";

type NavUser = { name: string; role: "ADMIN" | "EMPLOYEE"; avatarUrl?: string | null };

export default function Navbar({ user, organizationName }: { user: NavUser; organizationName: string }) {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/timesheet", label: "Timesheet" },
    { href: "/time-off", label: "Time Off" },
    { href: "/calendar", label: "Calendar" },
    ...(user.role === "ADMIN"
      ? [
          { href: "/projects", label: "Projects" },
          { href: "/team", label: "Team" },
          { href: "/reports", label: "Reports" },
          { href: "/approvals", label: "Approvals" },
          { href: "/invoices", label: "Invoices" },
        ]
      : []),
  ];

  return (
    <nav className="sticky top-0 z-20 border-b border-white/40 dark:border-white/10 bg-white/50 dark:bg-slate-950/50 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto max-w-6xl px-4 flex items-center justify-between h-16 gap-4">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
            <Logo className="h-7 w-7" />
            <span className="hidden sm:flex items-baseline gap-1.5">
              <BrandWordmark />
              {organizationName && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400 max-w-[12rem] truncate">{organizationName}</span>
                </>
              )}
            </span>
          </Link>
          <div className="flex items-center gap-1 overflow-x-auto min-w-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {links.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <Link href="/profile" className="hidden sm:flex shrink-0" aria-label="Your profile">
            <Avatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
          </Link>
          <span className="hidden lg:inline text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">{user.name}</span>
          <Link href="/settings" className="btn-ghost px-2.5 py-1.5 text-xs whitespace-nowrap hidden sm:inline-flex">Settings</Link>
          <form action={logoutAction}>
            <button type="submit" className="btn-ghost px-2.5 py-1.5 text-xs whitespace-nowrap">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}
