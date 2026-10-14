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
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background:
          "radial-gradient(60% 50% at 50% 0%, rgba(124,58,237,0.08), transparent), #f8fafc",
      }}
    >
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center justify-center gap-2 mb-6">
          <Logo />
          <span className="font-semibold text-slate-900">Timesheet</span>
        </Link>
        <RegisterForm />
      </div>
    </div>
  );
}
