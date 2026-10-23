"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import Avatar from "@/components/Avatar";
import BrandWordmark from "@/components/BrandWordmark";
import { ChevronDownIcon } from "@/components/icons";

type NavUser = { name: string; role: "ADMIN" | "EMPLOYEE"; avatarUrl?: string | null };

const PRIMARY_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/timesheet", label: "Timesheet" },
  { href: "/time-off", label: "Time Off" },
  { href: "/calendar", label: "Calendar" },
];

const ADMIN_LINKS = [
  { href: "/projects", label: "Projects" },
  { href: "/team", label: "Team" },
  { href: "/reports", label: "Reports" },
  { href: "/approvals", label: "Approvals" },
  { href: "/invoices", label: "Invoices" },
];

function linkClass(active: boolean) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition whitespace-nowrap shrink-0 ${
    active
      ? "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
  }`;
}

export default function Navbar({ user, organizationName }: { user: NavUser; organizationName: string }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const adminLinks = user.role === "ADMIN" ? ADMIN_LINKS : [];
  const moreActive = adminLinks.some((l) => l.href === pathname);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    setMoreOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  return (
    <nav className="sticky top-0 z-20 border-b border-white/40 dark:border-white/10 bg-white/50 dark:bg-slate-950/50 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto max-w-6xl px-4 flex items-center justify-between h-16 gap-3">
        <div className="flex items-center gap-4 min-w-0">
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
          <div className="hidden md:flex items-center gap-1">
            {PRIMARY_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass(pathname === l.href)}>
                {l.label}
              </Link>
            ))}
            {adminLinks.length > 0 && (
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((o) => !o)}
                  className={`${linkClass(moreActive)} inline-flex items-center gap-1`}
                >
                  More
                  <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
                </button>
                {moreOpen && (
                  <div className="absolute left-0 top-full mt-1.5 min-w-[160px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-30">
                    {adminLinks.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        className={`block rounded-lg px-3 py-2 text-sm font-medium transition whitespace-nowrap ${
                          pathname === l.href
                            ? "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        {l.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Avatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
              <span className="hidden lg:inline text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">{user.name}</span>
              <ChevronDownIcon className={`h-3.5 w-3.5 text-slate-400 dark:text-slate-500 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-full mt-1.5 min-w-[180px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-30">
                <p className="px-3 py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 truncate sm:hidden">{user.name}</p>
                <Link href="/profile" className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  Profile
                </Link>
                <Link href="/settings" className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  Settings
                </Link>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <form action={logoutAction}>
                  <button type="submit" className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition">
                    Sign out
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {[...PRIMARY_LINKS, ...adminLinks].map((l) => (
          <Link key={l.href} href={l.href} className={linkClass(pathname === l.href)}>
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
