import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, ymd, hhmm, dur, formatHours } from "@/lib/tz";
import { buildWhere } from "@/lib/reportQuery";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; userId?: string; projectId?: string; clientId?: string; tagId?: string }>;
}) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const offsetMin = await getOffsetMinutes();
  const filters = await searchParams;
  const where = buildWhere(filters, offsetMin, admin.organizationId);

  const [entries, users, projects, clients, tags] = await Promise.all([
    prisma.timeEntry.findMany({
      where,
      include: { user: true, project: { include: { client: true } }, task: true, tags: true },
      orderBy: { start: "desc" },
    }),
    prisma.user.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.project.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.client.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
  ]);

  const now = new Date();
  const hoursOf = (e: { start: Date; end: Date | null }) => dur(e.start, e.end ?? now);

  const byEmployee = new Map<string, { name: string; hours: number }>();
  for (const e of entries) {
    const cur = byEmployee.get(e.userId) ?? { name: e.user.name, hours: 0 };
    cur.hours += hoursOf(e);
    byEmployee.set(e.userId, cur);
  }

  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v) as [string, string][]
  ).toString();

  return (
    <div className="space-y-6">
      <div className="card">
        <form className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="from">From</label>
            <input id="from" name="from" type="date" defaultValue={filters.from} className="inp" />
          </div>
          <div>
            <label className="label" htmlFor="to">To</label>
            <input id="to" name="to" type="date" defaultValue={filters.to} className="inp" />
          </div>
          <div className="min-w-[160px]">
            <label className="label" htmlFor="userId">Employee</label>
            <select id="userId" name="userId" defaultValue={filters.userId ?? ""} className="inp">
              <option value="">All employees</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          {clients.length > 0 && (
            <div className="min-w-[160px]">
              <label className="label" htmlFor="clientId">Client</label>
              <select id="clientId" name="clientId" defaultValue={filters.clientId ?? ""} className="inp">
                <option value="">All clients</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="min-w-[160px]">
            <label className="label" htmlFor="projectId">Project</label>
            <select id="projectId" name="projectId" defaultValue={filters.projectId ?? ""} className="inp">
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          {tags.length > 0 && (
            <div className="min-w-[160px]">
              <label className="label" htmlFor="tagId">Tag</label>
              <select id="tagId" name="tagId" defaultValue={filters.tagId ?? ""} className="inp">
                <option value="">All tags</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}
          <button type="submit" className="btn">Filter</button>
          <a href={`/api/csv${exportQuery ? `?${exportQuery}` : ""}`} className="btn-ghost">
            Export CSV
          </a>
        </form>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Per-employee totals</h2>
        {byEmployee.size === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No entries match these filters.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...byEmployee.values()].map((e) => (
              <li key={e.name} className="py-2 flex items-center justify-between">
                <span className="text-sm">{e.name}</span>
                <span className="text-sm font-medium">{formatHours(e.hours)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card overflow-x-auto">
        <h2 className="font-medium mb-3">Entries</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No entries match these filters.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Employee</th>
                <th className="py-2 pr-3 font-medium">Client</th>
                <th className="py-2 pr-3 font-medium">Project</th>
                <th className="py-2 pr-3 font-medium">Task</th>
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Start</th>
                <th className="py-2 pr-3 font-medium">End</th>
                <th className="py-2 pr-3 font-medium text-right">Hours</th>
                <th className="py-2 pr-3 font-medium">Tags</th>
                <th className="py-2 pl-3 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2 pr-3">{e.user.name}</td>
                  <td className="py-2 pr-3">{e.project?.client?.name ?? "–"}</td>
                  <td className="py-2 pr-3">{e.project?.name ?? "–"}</td>
                  <td className="py-2 pr-3">{e.task?.name ?? "–"}</td>
                  <td className="py-2 pr-3">{ymd(e.start, offsetMin)}</td>
                  <td className="py-2 pr-3">{hhmm(e.start, offsetMin)}</td>
                  <td className="py-2 pr-3">{e.end ? hhmm(e.end, offsetMin) : "running"}</td>
                  <td className="py-2 pr-3 text-right">{formatHours(hoursOf(e))}</td>
                  <td className="py-2 pr-3">
                    {e.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {e.tags.map((t) => (
                          <span
                            key={t.id}
                            className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.color }} />
                            {t.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-2 pl-3 text-slate-500 dark:text-slate-400">{e.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
