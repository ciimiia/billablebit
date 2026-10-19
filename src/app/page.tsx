import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { posts } from "@/lib/blog";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Reveal from "@/components/Reveal";
import {
  ArrowRightIcon,
  BoltIcon,
  ChartIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  GridIcon,
  ShieldIcon,
  UsersIcon,
  XIcon,
} from "@/components/icons";

export const dynamic = "force-dynamic";

const trustRow = [
  { icon: BoltIcon, label: "One-click clock in" },
  { icon: ShieldIcon, label: "Correct across timezones" },
  { icon: ChartIcon, label: "CSV export, no lock-in" },
];

const features = [
  {
    icon: ClockIcon,
    title: "Clock in, anywhere",
    description: "One click to start a timer, pick a project, and go. Stop whenever you're done.",
  },
  {
    icon: UsersIcon,
    title: "Team & project control",
    description: "Admins manage people, projects, and access without touching a spreadsheet.",
  },
  {
    icon: ChartIcon,
    title: "Reports & CSV export",
    description: "Filter by date, employee, or project, then export clean data in one click.",
  },
];

const comparison = [
  { label: "Stops a double clock-in", sheet: false, app: true },
  { label: "Correct totals without formulas", sheet: false, app: true },
  { label: "Per-employee access control", sheet: false, app: true },
  { label: "One view for the whole team", sheet: false, app: true },
  { label: "Works without training", sheet: true, app: true },
];

const steps = [
  {
    step: "1",
    title: "Create your workspace",
    description: "The first account you create becomes the admin. No setup calls, no sales demo.",
  },
  {
    step: "2",
    title: "Add projects & your team",
    description: "Set up the projects you track time against, then invite teammates with a temporary password.",
  },
  {
    step: "3",
    title: "Clock in and out",
    description: "Everyone tracks their own time — one running timer per person, with a note and project attached.",
  },
  {
    step: "4",
    title: "Review & export",
    description: "See weekly timesheets per person, or pull a filtered report as a CSV.",
  },
];

const planFeatures = [
  "Unlimited projects & team members",
  "Weekly timesheets with per-project totals",
  "Admin reports filtered by date, employee, or project",
  "One-click CSV export",
];

const faqs = [
  {
    q: "How is this different from a spreadsheet?",
    a: "A spreadsheet doesn't know what a running timer is. This app keeps exactly one timer running per person, computes totals instead of relying on formulas you have to maintain, and gives each employee a view limited to their own hours.",
  },
  {
    q: "Can employees see each other's hours?",
    a: "No. Employees only see and manage their own time entries. Admins can see and manage everything, including team-wide reports.",
  },
  {
    q: "Does it handle different timezones correctly?",
    a: "Yes. Every day and week boundary, and every displayed time, is computed in the viewer's local timezone — not the server's — so totals are always right no matter where someone is clocking in from.",
  },
  {
    q: "Can I get my data out?",
    a: "Any admin can export a filtered CSV report at any time — by date range, employee, or project. Your data is never locked in.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const loggedIn = Boolean(user);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader loggedIn={loggedIn} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-20 bg-grid" />
        <div
          className="absolute -top-24 right-[6%] -z-10 h-80 w-80 rounded-full blur-3xl animate-blob"
          style={{ background: "radial-gradient(circle, rgba(255,138,61,0.22), transparent 70%)" }}
        />
        <div
          className="absolute top-16 left-[2%] -z-10 h-64 w-64 rounded-full blur-3xl animate-blob"
          style={{ background: "radial-gradient(circle, rgba(22,48,92,0.3), transparent 70%)", animationDelay: "4s" }}
        />
        <div
          className="absolute top-40 right-[28%] -z-10 h-56 w-56 rounded-full blur-3xl animate-blob"
          style={{ background: "radial-gradient(circle, rgba(22,48,92,0.22), transparent 70%)", animationDelay: "8s" }}
        />

        <div className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="max-w-2xl">
            <span className="eyebrow animate-fade-up">
              <BoltIcon className="h-3.5 w-3.5" /> Built for small teams
            </span>
            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.05] animate-fade-up [animation-delay:80ms]">
              Know exactly where<br />
              <span className="brand-text">every hour</span> went.
            </h1>
            <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-xl animate-fade-up [animation-delay:160ms]">
              Clock in, track hours by project, and see the week add up by itself.
              No spreadsheets, no end-of-month guessing.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3 animate-fade-up [animation-delay:240ms]">
              {loggedIn ? (
                <Link href="/dashboard" className="btn-navy-lg">
                  Go to dashboard <ArrowRightIcon />
                </Link>
              ) : (
                <>
                  <Link href="/register" className="btn-navy-lg">
                    Get started free <ArrowRightIcon />
                  </Link>
                  <Link href="/login" className="btn-ghost-lg">Sign in</Link>
                </>
              )}
            </div>
            <a
              href="/billablebit-extension.zip"
              download
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-2 pr-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:border-orange-300 dark:hover:border-orange-500/50 hover:-translate-y-0.5 transition animate-fade-up [animation-delay:280ms]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-from)]">
                <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                  <rect x="10.4" y="2" width="3.2" height="2.6" rx="0.8" fill="white" />
                  <circle cx="12" cy="13.6" r="8" stroke="white" strokeWidth="2.5" />
                </svg>
              </span>
              Download the Chrome extension
            </a>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 animate-fade-up [animation-delay:320ms]">
              {trustRow.map((t) => (
                <span key={t.label} className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <t.icon className="h-4 w-4 text-orange-500 dark:text-orange-400" />
                  {t.label}
                </span>
              ))}
            </div>
          </div>

          {/* Product preview mock — browser frame with sidebar + stats + chart */}
          <div className="mt-12 animate-fade-up [animation-delay:400ms]">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_32px_70px_-24px_rgba(255,138,61,0.3)] overflow-hidden transition duration-300 hover:shadow-[0_40px_80px_-24px_rgba(255,138,61,0.4)]">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-2.5 bg-slate-50/60 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                </div>
                <div className="flex-1 max-w-xs mx-auto rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs text-slate-400 dark:text-slate-500 text-center hidden sm:block">
                  billablebit.com/dashboard
                </div>
              </div>

              <div className="flex">
                <div className="hidden sm:flex w-40 shrink-0 flex-col gap-1 border-r border-slate-100 dark:border-slate-800 p-3">
                  {[
                    { label: "Dashboard", active: true },
                    { label: "Timesheet" },
                    { label: "Projects" },
                    { label: "Team" },
                    { label: "Reports" },
                  ].map((l) => (
                    <div
                      key={l.label}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        l.active
                          ? "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {l.label}
                    </div>
                  ))}
                </div>

                <div className="flex-1 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Client onboarding — flow review</p>
                      <p className="mt-1.5 text-3xl sm:text-4xl font-mono font-semibold tracking-tight text-slate-900 dark:text-slate-50">02:14:08</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Running
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-center">
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">Today</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">5h 42m</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-center">
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">This week</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">28h 10m</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-center">
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">Projects</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">4 active</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end gap-2 h-16">
                    {[40, 65, 50, 80, 60, 30, 20].map((h, i) => (
                      <div key={i} className="flex-1 rounded-t-md dark:brightness-125" style={{
                        height: `${h}%`,
                        backgroundImage: i === 3
                          ? "linear-gradient(135deg, var(--brand-from), var(--brand-to))"
                          : undefined,
                        backgroundColor: i === 3 ? undefined : "#e2e8f0",
                      }} />
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-7 text-center text-[10px] text-slate-400 dark:text-slate-500">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features — bento */}
      <Reveal>
        <section id="features" className="mx-auto max-w-6xl px-4 py-10 scroll-mt-16">
          <div className="text-center max-w-xl mx-auto">
            <span className="eyebrow">Features</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">Everything a small team needs</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">Nothing you have to configure for a week before it's useful.</p>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="card card-hover sm:col-span-2 lg:col-span-2 lg:row-span-1 flex flex-col sm:flex-row items-start gap-5">
              <div className="icon-tile shrink-0">
                <GridIcon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 dark:text-slate-100">Weekly timesheets</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-sm">
                  A clear grid of hours per project per day, with row, column, and grand totals computed for you.
                </p>
                <div className="mt-4 grid grid-cols-5 gap-1.5 max-w-xs">
                  {Array.from({ length: 15 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-5 rounded dark:brightness-110"
                      style={{ backgroundColor: [2, 4, 7, 9, 12].includes(i) ? "rgba(255,138,61,0.75)" : "#eef2ff" }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {features.map((f) => (
              <div key={f.title} className="card card-hover">
                <div className="icon-tile">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 font-medium text-slate-900 dark:text-slate-100">{f.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{f.description}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Comparison */}
      <Reveal>
        <section className="mx-auto max-w-4xl px-4 py-10">
          <div className="text-center max-w-xl mx-auto">
            <span className="eyebrow">Why switch</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">Spreadsheets vs. BillableBit</h2>
          </div>

          <div className="mt-10 card overflow-hidden p-0">
            <div className="grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_8rem_8rem] items-center px-5 py-3 bg-slate-50 dark:bg-slate-800/60 text-sm font-medium text-slate-500 dark:text-slate-400">
              <span>&nbsp;</span>
              <span className="text-center">Spreadsheet</span>
              <span className="text-center text-orange-700 dark:text-orange-300">BillableBit</span>
            </div>
            {comparison.map((row, i) => (
              <div
                key={row.label}
                className={`grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_8rem_8rem] items-center px-5 py-3.5 text-sm ${
                  i !== comparison.length - 1 ? "border-b border-slate-100 dark:border-slate-800" : ""
                }`}
              >
                <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                <span className="flex justify-center">
                  {row.sheet ? (
                    <CheckIcon className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <XIcon className="h-4 w-4 text-slate-300 dark:text-slate-700" />
                  )}
                </span>
                <span className="flex justify-center">
                  {row.app ? (
                    <CheckIcon className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  ) : (
                    <XIcon className="h-4 w-4 text-slate-300 dark:text-slate-700" />
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* How it works — dark section */}
      <section id="how-it-works" className="bg-slate-900 dark:bg-slate-900/60 dark:border-y dark:border-slate-800 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="text-center max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-orange-300">
              How it works
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl font-semibold text-white">From zero to a tracked week</h2>
            <p className="mt-2 text-slate-400">Four steps, no onboarding call required.</p>
          </div>

          <div className="mt-14 relative grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="hidden lg:block absolute top-5 left-[12.5%] right-[12.5%] h-px bg-white/10" />
            {steps.map((s) => (
              <div key={s.step} className="relative text-center">
                <div
                  className="mx-auto h-10 w-10 rounded-full flex items-center justify-center font-semibold text-white shadow-sm relative z-10"
                  style={{ backgroundImage: "linear-gradient(135deg, var(--brand-from), var(--brand-to))" }}
                >
                  {s.step}
                </div>
                <h3 className="mt-4 font-medium text-white">{s.title}</h3>
                <p className="mt-1.5 text-sm text-slate-400">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <Reveal>
        <section id="pricing" className="mx-auto max-w-4xl px-4 py-10 scroll-mt-16">
          <div className="text-center max-w-xl mx-auto">
            <span className="eyebrow">Pricing</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">Free while you're getting started</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">Self-host it, invite your team, no credit card.</p>
          </div>

          <div className="mt-10 max-w-sm mx-auto card text-center py-8">
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400">Workspace</p>
            <p className="mt-2 text-4xl font-semibold text-slate-900 dark:text-slate-50">Free</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Unlimited people, unlimited projects</p>
            <ul className="mt-6 space-y-2.5 text-left">
              {planFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <CheckIcon className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Link href={user ? "/dashboard" : "/register"} className="btn-navy w-full mt-7">
              {user ? "Go to dashboard" : "Get started free"}
            </Link>
          </div>
        </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
        <section className="mx-auto max-w-3xl px-4 py-10">
          <div className="text-center max-w-xl mx-auto">
            <span className="eyebrow">FAQ</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">Common questions</h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>
                  {f.q}
                  <ChevronDownIcon className="faq-chevron" />
                </summary>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Blog preview */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="eyebrow">Blog</span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">From the blog</h2>
            </div>
            <Link href="/blog" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 shrink-0">
              View all posts <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            {posts.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="card card-hover block">
                <p className="text-xs font-medium text-orange-600 dark:text-orange-400">{p.date}</p>
                <h3 className="mt-2 font-medium text-slate-900 dark:text-slate-100">{p.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3">{p.excerpt}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                  Read more <ArrowRightIcon className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      {/* CTA band */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <div
            className="relative overflow-hidden rounded-3xl text-center py-14 px-6 text-white shadow-[0_24px_60px_-20px_rgba(22,48,92,0.5)]"
            style={{ backgroundColor: "var(--brand-navy)" }}
          >
            <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <h2 className="text-3xl sm:text-4xl font-semibold relative">Ready to track your first hour?</h2>
            <p className="mt-2 text-blue-100 relative">Create the first account for your workspace in under a minute.</p>
            <div className="mt-7 relative">
              {loggedIn ? (
                <Link href="/dashboard" className="btn-lg">
                  Go to dashboard <ArrowRightIcon />
                </Link>
              ) : (
                <Link href="/register" className="btn-lg">
                  Get started free <ArrowRightIcon />
                </Link>
              )}
            </div>
          </div>
        </section>
      </Reveal>

      <div className="mt-auto">
        <SiteFooter />
      </div>
    </div>
  );
}
