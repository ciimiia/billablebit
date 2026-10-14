import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import Logo from "@/components/Logo";
import RegisterForm from "./RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.08),transparent)] dark:bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.15),transparent)] bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center justify-center gap-2 mb-6">
          <Logo />
          <span className="font-semibold text-slate-900 dark:text-slate-100">Timesheet</span>
        </Link>
        <RegisterForm />
      </div>
    </div>
  );
}
