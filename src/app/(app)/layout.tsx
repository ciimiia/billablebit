import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Navbar from "@/components/Navbar";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const company = await prisma.company.findUnique({ where: { id: user.companyId } });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar user={{ name: user.name, role: user.role }} companyName={company?.name ?? ""} />
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
