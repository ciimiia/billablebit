import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { updateProjectSettingsAction } from "../actions";
import { archiveTaskAction, restoreTaskAction } from "./taskActions";
import TaskForm from "./TaskForm";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");

  const { id } = await params;

  const [project, clients, tasks] = await Promise.all([
    prisma.project.findFirst({ where: { id, organizationId: user.organizationId }, include: { client: true } }),
    prisma.client.findMany({ where: { organizationId: user.organizationId, archived: false }, orderBy: { name: "asc" } }),
    prisma.task.findMany({ where: { projectId: id }, orderBy: [{ archived: "asc" }, { name: "asc" }] }),
  ]);

  if (!project) notFound();

  return (
    <div className="space-y-6">
      <Link href="/projects" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">← Back to projects</Link>

      <div className="card">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: project.color }} />
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{project.name}</h1>
        </div>

        <form action={updateProjectSettingsAction} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="projectId" value={project.id} />
          <div className="min-w-[200px]">
            <label className="label" htmlFor="clientId">Client</label>
            <select id="clientId" name="clientId" defaultValue={project.clientId ?? ""} className="inp">
              <option value="">No client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              name="defaultBillable"
              value="true"
              defaultChecked={project.defaultBillable}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
            />
            Billable by default
          </label>
          <button type="submit" className="btn-ghost">Save</button>
        </form>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New task</h2>
          <TaskForm projectId={project.id} />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Tasks</h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No tasks yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {tasks.map((t) => (
                <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className={t.archived ? "text-slate-400 dark:text-slate-600 line-through" : ""}>{t.name}</span>
                  {t.archived ? (
                    <form action={restoreTaskAction.bind(null, t.id, project.id)}>
                      <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Restore</button>
                    </form>
                  ) : (
                    <form action={archiveTaskAction.bind(null, t.id, project.id)}>
                      <button type="submit" className="btn-danger">Archive</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
