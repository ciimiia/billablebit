import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Logo from "@/components/Logo";
import BrandWordmark from "@/components/BrandWordmark";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

function safeNextPath(next: string | undefined): string | undefined {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return undefined;
  return next;
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: nextRaw } = await searchParams;
  const next = safeNextPath(nextRaw);

  const user = await getCurrentUser();
  if (user) redirect(next ?? "/dashboard");

  const userCount = await prisma.user.count();
  if (userCount === 0) {
    redirect("/register");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(255,138,61,0.08),transparent)] dark:bg-[radial-gradient(60%_50%_at_50%_0%,rgba(255,138,61,0.15),transparent)] bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center justify-center gap-2 mb-6">
          <Logo />
          <BrandWordmark />
        </Link>
        <LoginForm next={next} />
      </div>
    </div>
  );
}
