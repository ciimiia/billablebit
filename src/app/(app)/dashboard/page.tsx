import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, startOfDay, startOfWeek, addDays, ymd, hhmm, dur, formatHours } from "@/lib/tz";
import Timer from "@/components/Timer";
import TagCheckboxes from "@/components/TagCheckboxes";
import EditEntryModal from "@/components/EditEntryModal";
import SplitClockOutModal from "@/components/SplitClockOutModal";
import ProjectTaskSelect from "@/components/ProjectTaskSelect";
import { clockInAction, clockOutAction, deleteEntryAction } from "./actions";
import { computeMonthlyReport } from "@/lib/monthlyReport";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  WITHIN: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
  UNDER: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  OVER: "text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10",
};

function fmt(n: number): string {
  return n.toFixed(1);
}

export default async function DashboardPage() {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();
  const now = new Date();

  const todayStart = startOfDay(now, offsetMin);
  const todayEnd = addDays(todayStart, 1);
  const weekStart = startOfWeek(now, offsetMin);
  const weekEnd = addDays(weekStart, 7);

  const [projects, tags, runningEntry, weekEntries] = await Promise.all([
    prisma.project.findMany({
      where: { organizationId: user.organizationId, archived: false },
      include: { client: true, tasks: { where: { archived: false }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.tag.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    }),
    prisma.timeEntry.findFirst({ where: { userId: user.id, end: null }, include: { project: true, task: true } }),
    prisma.timeEntry.findMany({
      where: { userId: user.id, start: { gte: weekStart, lt: weekEnd } },
      include: { project: { include: { client: true } }, task: true, tags: true },
      orderBy: { start: "desc" },
    }),
  ]);

  const effectiveEnd = (e: { start: Date; end: Date | null }) => e.end ?? now;

  const todayTotal = weekEntries
    .filter((e) => e.start >= todayStart && e.start < todayEnd)
    .reduce((sum, e) => sum + dur(e.start, effectiveEnd(e)), 0);

  const weekTotal = weekEntries.reduce((sum, e) => sum + dur(e.start, effectiveEnd(e)), 0);

  const [thisYear, thisMonth] = ymd(now, offsetMin).slice(0, 7).split("-").map(Number);
  const monthly = await computeMonthlyReport({
    organizationId: user.organizationId,
    year: thisYear,
    month: thisMonth,
    offsetMin,
    approvedOnly: false,
    userId: user.id,
  });
  const myMonth = monthly.rows[0];

  return (
    <div className="space-y-6">
      <div className="card">
        {runningEntry ? (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {runningEntry.project ? runningEntry.project.name : "No project"}
                {runningEntry.task ? ` · ${runningEntry.task.name}` : ""}
                {runningEntry.note ? ` — ${runningEntry.note}` : ""}
              </p>
              <div className="text-3xl mt-1">
                <Timer startMs={runningEntry.start.getTime()} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SplitClockOutModal entryId={runningEntry.id} startMs={runningEntry.start.getTime()} projects={projects} />
              <form action={clockOutAction.bind(null, runningEntry.id)}>
                <button type="submit" className="btn bg-red-600 hover:bg-red-700">
                  Clock out
                </button>
              </form>
            </div>
          </div>
        ) : (
          <form action={clockInAction} className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <ProjectTaskSelect projects={projects} />
              <div className="flex-[2] min-w-[200px]">
                <label className="label" htmlFor="note">Note</label>
                <input id="note" name="note" type="text" className="inp" placeholder="What are you working on?" />
              </div>
              <button type="submit" className="btn">Clock in</button>
            </div>
            {tags.length > 0 && (
              <div>
                <label className="label">Tags</label>
                <TagCheckboxes tags={tags} />
              </div>
            )}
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

      {myMonth && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-medium">This month</h2>
            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[myMonth.status]}`}>
              {myMonth.status}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Target</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(myMonth.target)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Tracked</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(myMonth.tracked)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Difference</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(myMonth.difference)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Percent</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                {myMonth.percent === null ? "–" : `${fmt(myMonth.percent)}%`}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-6 text-sm text-slate-500 dark:text-slate-400">
            <span>{myMonth.workdaysRemaining} working {myMonth.workdaysRemaining === 1 ? "day" : "days"} left</span>
            <span>Projected month-end: <span className="font-medium text-slate-700 dark:text-slate-300">{formatHours(myMonth.projectedTotal)}</span></span>
          </div>
        </div>
      )}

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
                      {e.project?.client ? (
                        <span className="text-slate-400 dark:text-slate-500 font-normal"> ({e.project.client.name})</span>
                      ) : null}
                      {e.task ? <span className="text-slate-500 dark:text-slate-400 font-normal"> · {e.task.name}</span> : null}
                      {e.note ? <span className="text-slate-500 dark:text-slate-400 font-normal"> — {e.note}</span> : null}
                      {!e.billable && (
                        <span className="ml-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 align-middle">
                          Non-billable
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {hhmm(e.start, offsetMin)} – {e.end ? hhmm(e.end, offsetMin) : "running"}
                    </p>
                    {e.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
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
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-slate-600 dark:text-slate-400">{formatHours(dur(e.start, effectiveEnd(e)))}</span>
                  <EditEntryModal
                    entry={{
                      id: e.id,
                      date: ymd(e.start, offsetMin),
                      from: hhmm(e.start, offsetMin),
                      to: e.end ? hhmm(e.end, offsetMin) : "",
                      projectId: e.projectId ?? "",
                      taskId: e.taskId ?? "",
                      tagIds: e.tags.map((t) => t.id),
                      note: e.note,
                      billable: e.billable,
                    }}
                    projects={projects}
                    tags={tags}
                  />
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
