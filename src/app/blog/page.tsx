import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { posts } from "@/lib/blog";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { ArrowRightIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function BlogIndexPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <SiteHeader loggedIn={Boolean(user)} />

      <section className="mx-auto max-w-3xl px-4 py-12 flex-1 w-full">
        <span className="eyebrow">Blog</span>
        <h1 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">Notes on time tracking</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">From the team building this tool.</p>

        <div className="mt-8 space-y-3">
          {posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="card card-hover block">
              <p className="text-xs font-medium text-orange-600 dark:text-orange-400">{p.date} · {p.author}</p>
              <h2 className="mt-2 text-lg font-medium text-slate-900 dark:text-slate-100">{p.title}</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{p.excerpt}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                Read more <ArrowRightIcon className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
