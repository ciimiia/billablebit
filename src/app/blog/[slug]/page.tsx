import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getPost } from "@/lib/blog";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const user = await getCurrentUser();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader loggedIn={Boolean(user)} />

      <article className="mx-auto max-w-2xl px-4 py-12 flex-1 w-full">
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← Back to blog
        </Link>

        <h1 className="mt-4 text-3xl sm:text-4xl font-semibold text-slate-900 leading-tight">{post.title}</h1>
        <p className="mt-2 text-sm font-medium text-slate-400">{post.date} · {post.author}</p>

        <div className="mt-6 space-y-4 text-slate-700 leading-relaxed">
          {post.content.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </article>

      <SiteFooter />
    </div>
  );
}
