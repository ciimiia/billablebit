import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, startOfWeek, addDays, ymd, weekdayLabel, monthDayLabel, dur, formatHours, hhmm } from "@/lib/tz";
import { deleteEntryAction } from "../dashboard/actions";
import { submitTimesheetAction } from "./actions";
import EditEntryModal from "@/components/EditEntryModal";
import ManualEntryForm from "./ManualEntryForm";

const STATUS_STYLE: Record<string, string> = {
  OPEN: "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  SUBMITTED: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  APPROVED: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
  REJECTED: "text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10",
};

export const dynamic = "force-dynamic";

export default async function TimesheetPage({
  searchParams,
}: {
  searchParams: Promise<{ w?: string }>;
}) {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();
  const { w } = await searchParams;

  const anchor = w ? new Date(`${w}T12:00:00Z`) : new Date();
  const weekStart = startOfWeek(anchor, offsetMin);
  const weekEnd = addDays(weekStart, 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const [entries, projects, tags, timesheet] = await Promise.all([
    prisma.timeEntry.findMany({
      where: { userId: user.id, start: { gte: weekStart, lt: weekEnd } },
      include: { project: { include: { client: true } }, task: true, tags: true },
      orderBy: { start: "asc" },
    }),
    prisma.project.findMany({
      where: { organizationId: user.organizationId, archived: false },
      include: { client: true, tasks: { where: { archived: false }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.tag.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    }),
    prisma.timesheet.findUnique({ where: { userId_weekStart: { userId: user.id, weekStart } } }),
  ]);

  const status = timesheet?.status ?? "OPEN";
  const locked = status === "APPROVED";
  const canSubmit = status === "OPEN" || status === "REJECTED";

  const now = new Date();
  const hoursOf = (e: { start: Date; end: Date | null }) => dur(e.start, e.end ?? now);

  type Row = { key: string; label: string; clientName: string | null; color: string; byDay: number[] };
  const rows = new Map<string, Row>();

  for (const e of entries) {
    const key = e.projectId ?? "none";
    if (!rows.has(key)) {
      rows.set(key, {
        key,
        label: e.project ? e.project.name : "No project",
        clientName: e.project?.client?.name ?? null,
        color: e.project?.color ?? "#94a3b8",
        byDay: Array(7).fill(0),
      });
    }
    const dayIndex = days.findIndex((d) => ymd(d, offsetMin) === ymd(e.start, offsetMin));
    if (dayIndex >= 0) {
      rows.get(key)!.byDay[dayIndex] += hoursOf(e);
    }
  }

  const rowList = [...rows.values()];
  const colTotals = Array(7)
    .fill(0)
    .map((_, i) => rowList.reduce((sum, r) => sum + r.byDay[i], 0));
  const grandTotal = colTotals.reduce((a, b) => a + b, 0);

  const prevWeek = ymd(addDays(weekStart, -7), offsetMin);
  const nextWeek = ymd(addDays(weekStart, 7), offsetMin);

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-medium">
            Week of {monthDayLabel(weekStart, offsetMin)} – {monthDayLabel(addDays(weekStart, 6), offsetMin)}
          </h2>
          <div className="flex gap-2">
            <Link href={`/timesheet?w=${prevWeek}`} className="btn-ghost">← Prev</Link>
            <Link href={`/timesheet?w=${nextWeek}`} className="btn-ghost">Next →</Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div className="flex items-center gap-2">
            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[status]}`}>
              {status}
            </span>
            {status === "APPROVED" && (
              <span className="text-xs text-slate-500 dark:text-slate-400">This week is locked. Ask an admin to reopen it to make changes.</span>
            )}
            {status === "SUBMITTED" && (
              <span className="text-xs text-slate-500 dark:text-slate-400">Submitted, awaiting review.</span>
            )}
            {status === "REJECTED" && timesheet?.comment && (
              <span className="text-xs text-red-600 dark:text-red-400">Rejected: &ldquo;{timesheet.comment}&rdquo;</span>
            )}
          </div>
          {canSubmit && (
            <form action={submitTimesheetAction.bind(null, ymd(weekStart, offsetMin))}>
              <button type="submit" className="btn">
                {status === "REJECTED" ? "Resubmit week" : "Submit week"}
              </button>
            </form>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Project</th>
                {days.map((d) => (
                  <th key={d.toISOString()} className="py-2 px-2 font-medium text-center">
                    {weekdayLabel(d, offsetMin)}
                    <div className="text-xs text-slate-400 dark:text-slate-500">{monthDayLabel(d, offsetMin)}</div>
                  </th>
                ))}
                <th className="py-2 pl-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rowList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-4 text-center text-slate-500 dark:text-slate-400">
                    No entries this week.
                  </td>
                </tr>
              ) : (
                rowList.map((r) => (
                  <tr key={r.key} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                        <span>
                          {r.label}
                          {r.clientName && (
                            <span className="block text-xs text-slate-400 dark:text-slate-500">{r.clientName}</span>
                          )}
                        </span>
                      </span>
                    </td>
                    {r.byDay.map((h, i) => (
                      <td key={i} className="py-2 px-2 text-center text-slate-600 dark:text-slate-400">
                        {h > 0 ? formatHours(h) : "–"}
                      </td>
                    ))}
                    <td className="py-2 pl-3 text-right font-medium">{formatHours(r.byDay.reduce((a, b) => a + b, 0))}</td>
                  </tr>
                ))
              )}
            </tbody>
            {rowList.length > 0 && (
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-700 font-medium">
                  <td className="py-2 pr-3">Total</td>
                  {colTotals.map((t, i) => (
                    <td key={i} className="py-2 px-2 text-center">{t > 0 ? formatHours(t) : "–"}</td>
                  ))}
                  <td className="py-2 pl-3 text-right">{formatHours(grandTotal)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {!locked && <ManualEntryForm projects={projects} tags={tags} />}

      <div className="card">
        <h2 className="font-medium mb-3">Entries</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No entries this week.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((e) => (
              <li key={e.id} className="py-3 flex items-center justify-between gap-3">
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
                    {ymd(e.start, offsetMin)} · {hhmm(e.start, offsetMin)} – {e.end ? hhmm(e.end, offsetMin) : "running"}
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
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-slate-600 dark:text-slate-400">{formatHours(hoursOf(e))}</span>
                  {!locked && (
                    <>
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
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
