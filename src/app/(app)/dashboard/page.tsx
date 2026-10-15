import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, startOfDay, startOfWeek, addDays, hhmm, dur, formatHours } from "@/lib/tz";
import Timer from "@/components/Timer";
import { clockInAction, clockOutAction, deleteEntryAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();
  const now = new Date();

  const todayStart = startOfDay(now, offsetMin);
  const todayEnd = addDays(todayStart, 1);
  const weekStart = startOfWeek(now, offsetMin);
  const weekEnd = addDays(weekStart, 7);

  const [projects, runningEntry, weekEntries] = await Promise.all([
    prisma.project.findMany({
      where: { organizationId: user.organizationId, archived: false },
      orderBy: { name: "asc" },
    }),
    prisma.timeEntry.findFirst({ where: { userId: user.id, end: null }, include: { project: true } }),
    prisma.timeEntry.findMany({
      where: { userId: user.id, start: { gte: weekStart, lt: weekEnd } },
      include: { project: true },
      orderBy: { start: "desc" },
    }),
  ]);

  const effectiveEnd = (e: { start: Date; end: Date | null }) => e.end ?? now;

  const todayTotal = weekEntries
    .filter((e) => e.start >= todayStart && e.start < todayEnd)
    .reduce((sum, e) => sum + dur(e.start, effectiveEnd(e)), 0);

  const weekTotal = weekEntries.reduce((sum, e) => sum + dur(e.start, effectiveEnd(e)), 0);

  return (
    <div className="space-y-6">
      <div className="card">
        {runningEntry ? (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {runningEntry.project ? runningEntry.project.name : "No project"}
                {runningEntry.note ? ` — ${runningEntry.note}` : ""}
              </p>
              <div className="text-3xl mt-1">
                <Timer startMs={runningEntry.start.getTime()} />
              </div>
            </div>
            <form action={clockOutAction.bind(null, runningEntry.id)}>
              <button type="submit" className="btn bg-red-600 hover:bg-red-700">
                Clock out
              </button>
            </form>
          </div>
        ) : (
          <form action={clockInAction} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[160px]">
              <label className="label" htmlFor="projectId">Project</label>
              <select id="projectId" name="projectId" className="inp">
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="flex-[2] min-w-[200px]">
              <label className="label" htmlFor="note">Note</label>
              <input id="note" name="note" type="text" className="inp" placeholder="What are you working on?" />
            </div>
            <button type="submit" className="btn">Clock in</button>
          </form>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <p className="text-sm text-slate-500 dark:text-slate-400">Today</p>
          <p className="text-2xl font-semibold mt-1">{formatHours(todayTotal)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500 dark:text-slate-400">This week</p>
          <p className="text-2xl font-semibold mt-1">{formatHours(weekTotal)}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">This week&apos;s entries</h2>
        {weekEntries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No entries yet this week.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {weekEntries.map((e) => (
              <li key={e.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: e.project?.color ?? "#94a3b8" }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {e.project ? e.project.name : "No project"}
                      {e.note ? <span className="text-slate-500 dark:text-slate-400 font-normal"> — {e.note}</span> : null}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {hhmm(e.start, offsetMin)} – {e.end ? hhmm(e.end, offsetMin) : "running"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-slate-600 dark:text-slate-400">{formatHours(dur(e.start, effectiveEnd(e)))}</span>
                  <form action={deleteEntryAction.bind(null, e.id)}>
                    <button type="submit" className="btn-danger">Delete</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
