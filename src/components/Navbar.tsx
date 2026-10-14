"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import Logo from "@/components/Logo";

type NavUser = { name: string; role: "ADMIN" | "EMPLOYEE" };

export default function Navbar({ user, companyName }: { user: NavUser; companyName: string }) {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/timesheet", label: "Timesheet" },
    ...(user.role === "ADMIN"
      ? [
          { href: "/projects", label: "Projects" },
          { href: "/team", label: "Team" },
          { href: "/reports", label: "Reports" },
        ]
      : []),
  ];

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <nav className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
      <div className="mx-auto max-w-5xl px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo className="h-7 w-7" />
            <span className="hidden sm:flex items-baseline gap-1.5">
              <span className="font-semibold text-slate-900">Timesheet</span>
              {companyName && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-sm text-slate-500 max-w-[12rem] truncate">{companyName}</span>
                </>
              )}
            </span>
          </Link>
          <div className="flex items-center gap-1">
            {links.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
            {initials}
          </span>
          <span className="hidden md:inline text-sm text-slate-600">{user.name}</span>
          <form action={logoutAction}>
            <button type="submit" className="btn-ghost px-3 py-1.5 text-xs">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}
