import Link from "next/link";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

export default function SiteHeader({ loggedIn }: { loggedIn: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Logo />
          <span className="font-semibold text-slate-900 dark:text-slate-100">Timesheet</span>
        </Link>

        <nav className="hidden sm:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-400">
          <Link href="/#features" className="hover:text-slate-900 dark:hover:text-slate-100 transition">Features</Link>
          <Link href="/#how-it-works" className="hover:text-slate-900 dark:hover:text-slate-100 transition">How it works</Link>
          <Link href="/#pricing" className="hover:text-slate-900 dark:hover:text-slate-100 transition">Pricing</Link>
          <Link href="/blog" className="hover:text-slate-900 dark:hover:text-slate-100 transition">Blog</Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {loggedIn ? (
            <Link href="/dashboard" className="btn">Go to dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">Sign in</Link>
              <Link href="/register" className="btn hidden sm:inline-flex">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
