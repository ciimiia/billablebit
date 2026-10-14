import Link from "next/link";
import Logo from "@/components/Logo";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#pricing", label: "Pricing" },
    ],
  },
  {
    title: "Resources",
    links: [{ href: "/blog", label: "Blog" }],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Get started" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-col sm:flex-row sm:justify-between gap-10">
          <div className="max-w-xs">
            <Link href="/" className="flex items-center gap-2">
              <Logo className="h-7 w-7" />
              <span className="font-semibold text-slate-900 dark:text-slate-100">Timesheet</span>
            </Link>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Simple, accurate time tracking for small teams — no spreadsheets required.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-8 sm:gap-12">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{col.title}</p>
                <ul className="mt-3 space-y-2">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-400 dark:text-slate-500">
          © {new Date().getFullYear()} Timesheet. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
