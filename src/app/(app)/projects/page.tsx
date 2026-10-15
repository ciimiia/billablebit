import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createProjectAction, archiveProjectAction, restoreProjectAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");

  const projects = await prisma.project.findMany({
    where: { organizationId: user.organizationId },
    orderBy: [{ archived: "asc" }, { name: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">New project</h2>
        <form action={createProjectAction} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="label" htmlFor="name">Name</label>
            <input id="name" name="name" type="text" required className="inp" />
          </div>
          <div>
            <label className="label" htmlFor="color">Color</label>
            <input id="color" name="color" type="color" defaultValue="#6366f1" className="h-9 w-16 rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800" />
          </div>
          <button type="submit" className="btn">Create</button>
        </form>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Projects</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No projects yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {projects.map((p) => (
              <li key={p.id} className="py-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className={p.archived ? "text-slate-400 dark:text-slate-600 line-through" : ""}>{p.name}</span>
                </span>
                {p.archived ? (
                  <form action={restoreProjectAction.bind(null, p.id)}>
                    <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Restore</button>
                  </form>
                ) : (
                  <form action={archiveProjectAction.bind(null, p.id)}>
                    <button type="submit" className="btn-danger">Archive</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
