"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import Avatar from "@/components/Avatar";
import BrandWordmark from "@/components/BrandWordmark";
import {
  GridIcon,
  ClockIcon,
  PalmIcon,
  CalendarIcon,
  FolderIcon,
  UsersIcon,
  ChartIcon,
  CheckIcon,
  ReceiptIcon,
  ChevronDownIcon,
  HamburgerIcon,
  XIcon,
} from "@/components/icons";

type NavUser = { name: string; role: "ADMIN" | "EMPLOYEE"; avatarUrl?: string | null };
type NavLink = { href: string; label: string; icon: (p: { className?: string }) => React.ReactElement };

const PRIMARY_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Dashboard", icon: GridIcon },
  { href: "/timesheet", label: "Timesheet", icon: ClockIcon },
  { href: "/time-off", label: "Time Off", icon: PalmIcon },
  { href: "/calendar", label: "Calendar", icon: CalendarIcon },
];

const ADMIN_LINKS: NavLink[] = [
  { href: "/projects", label: "Projects", icon: FolderIcon },
  { href: "/team", label: "Team", icon: UsersIcon },
  { href: "/reports", label: "Reports", icon: ChartIcon },
  { href: "/approvals", label: "Approvals", icon: CheckIcon },
  { href: "/invoices", label: "Invoices", icon: ReceiptIcon },
];

function NavItem({ link, active, onClick }: { link: NavLink; active: boolean; onClick?: () => void }) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
        active
          ? "bg-[var(--brand-from)] text-white shadow-sm"
          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      {link.label}
    </Link>
  );
}

function SidebarContents({
  user,
  organizationName,
  pathname,
  onNavigate,
}: {
  user: NavUser;
  organizationName: string;
  pathname: string;
  onNavigate?: () => void;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const adminLinks = user.role === "ADMIN" ? ADMIN_LINKS : [];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pt-5 pb-4">
        <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onNavigate}>
          <Logo className="h-9 w-9" />
          <div className="min-w-0">
            <BrandWordmark className="text-[15px]" />
            {organizationName && (
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{organizationName}</p>
            )}
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {PRIMARY_LINKS.map((l) => (
          <NavItem key={l.href} link={l} active={pathname === l.href} onClick={onNavigate} />
        ))}

        {adminLinks.length > 0 && (
          <>
            <p className="px-3 pt-5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Manage
            </p>
            {adminLinks.map((l) => (
              <NavItem key={l.href} link={l} active={pathname === l.href} onClick={onNavigate} />
            ))}
          </>
        )}
      </nav>

      <div className="border-t border-slate-100 dark:border-slate-800 p-3">
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Avatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
            <span className="min-w-0 flex-1 text-left text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">
              {user.name}
            </span>
            <ThemeToggle />
            <ChevronDownIcon className={`h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
          </button>
          {profileOpen && (
            <div className="absolute bottom-full left-0 mb-1.5 w-full min-w-[180px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-30">
              <Link href="/profile" onClick={onNavigate} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                Profile
              </Link>
              <Link href="/settings" onClick={onNavigate} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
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
  );
}

export default function Sidebar({ user, organizationName }: { user: NavUser; organizationName: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Logo className="h-8 w-8" />
          <BrandWordmark />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          aria-label="Open menu"
        >
          <HamburgerIcon className="h-5 w-5" />
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex" onClick={() => setMobileOpen(false)}>
          <div className="w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-end px-3 pt-3">
              <button type="button" onClick={() => setMobileOpen(false)} className="p-1.5 text-slate-400 dark:text-slate-500" aria-label="Close menu">
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <SidebarContents user={user} organizationName={organizationName} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="flex-1 bg-black/40" />
        </div>
      )}

      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-20">
        <SidebarContents user={user} organizationName={organizationName} pathname={pathname} />
      </aside>
    </>
  );
}
