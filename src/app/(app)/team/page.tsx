import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { setActiveAction } from "./actions";
import AddMemberForm from "./AddMemberForm";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const members = await prisma.user.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <AddMemberForm />

      <div className="card">
        <h2 className="font-medium mb-3">Team</h2>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {members.map((m) => (
            <li key={m.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">
                  {m.name} {m.id === admin.id && <span className="text-slate-400 dark:text-slate-500">(you)</span>}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {m.email} · {m.role} {!m.active && <span className="text-red-500 dark:text-red-400">· inactive</span>}
                </p>
              </div>
              {m.active ? (
                <form action={setActiveAction.bind(null, m.id, false)}>
                  <button type="submit" disabled={m.id === admin.id} className="btn-danger">
                    Deactivate
                  </button>
                </form>
              ) : (
                <form action={setActiveAction.bind(null, m.id, true)}>
                  <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Activate</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
