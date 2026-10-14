import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Logo from "@/components/Logo";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const userCount = await prisma.user.count();
  if (userCount === 0) {
    redirect("/register");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.08),transparent)] dark:bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.15),transparent)] bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center justify-center gap-2 mb-6">
          <Logo />
          <span className="font-semibold text-slate-900 dark:text-slate-100">Timesheet</span>
        </Link>
        <LoginForm />
      </div>
    </div>
  );
}
