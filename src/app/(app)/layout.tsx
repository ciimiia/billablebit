import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Sidebar from "@/components/Sidebar";
import TimerActivityWatcher from "@/components/TimerActivityWatcher";
import { acknowledgeBudgetAlertAction } from "@/app/(app)/projects/actions";

export const dynamic = "force-dynamic";

const ALERT_LABEL: Record<string, string> = {
  HOURS_80: "has used 80% of its hour budget",
  HOURS_100: "has reached its hour budget",
  AMOUNT_80: "has used 80% of its budget",
  AMOUNT_100: "has reached its budget",
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const organization = await prisma.organization.findUnique({ where: { id: user.organizationId } });

  const budgetAlerts =
    user.role === "ADMIN"
      ? await prisma.budgetAlert.findMany({
          where: { organizationId: user.organizationId, acknowledged: false },
          include: { project: true },
          orderBy: { createdAt: "desc" },
        })
      : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar user={{ name: user.name, role: user.role, avatarUrl: user.avatarUrl }} organizationName={organization?.name ?? ""} />
      <TimerActivityWatcher />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-5xl px-4 py-6 space-y-4 lg:px-8 lg:py-8">
        {budgetAlerts.length > 0 && (
          <div className="space-y-2">
            {budgetAlerts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-2.5 text-sm text-amber-800 dark:text-amber-300"
              >
                <span>
                  Project <strong>{a.project.name}</strong> {ALERT_LABEL[a.kind] ?? "has crossed a budget threshold"}.
                </span>
                <form action={acknowledgeBudgetAlertAction.bind(null, a.id)}>
                  <button type="submit" className="text-amber-700 dark:text-amber-300 hover:underline shrink-0">
                    Dismiss
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
        {children}
        </div>
      </main>
    </div>
  );
}
