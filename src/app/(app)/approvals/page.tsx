import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, addDays, monthDayLabel, ymd, dur, formatHours } from "@/lib/tz";
import { weekStartFromParam } from "@/lib/timesheets";
import { reopenTimesheetAction, approveTimeOffRequestAction, rejectTimeOffRequestAction } from "./actions";
import ApprovalForm from "./ApprovalForm";
import Avatar from "@/components/Avatar";

const TIME_OFF_STATUS_STYLE: Record<string, string> = {
  PENDING: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  APPROVED: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
  REJECTED: "text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10",
};

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  OPEN: "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  SUBMITTED: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  APPROVED: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
  REJECTED: "text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10",
};

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ w?: string }>;
}) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const offsetMin = await getOffsetMinutes();
  const { w } = await searchParams;
  const weekStart = weekStartFromParam(w, offsetMin);
  const weekEnd = addDays(weekStart, 7);

  const [users, timesheets, entries, timeOffRequests] = await Promise.all([
    prisma.user.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.timesheet.findMany({
      where: { organizationId: admin.organizationId, weekStart },
      include: { reviewer: true },
    }),
    prisma.timeEntry.findMany({
      where: { organizationId: admin.organizationId, start: { gte: weekStart, lt: weekEnd } },
      select: { userId: true, start: true, end: true },
    }),
    prisma.timeOffRequest.findMany({
      where: { organizationId: admin.organizationId, status: "PENDING" },
      include: { user: true, type: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const now = new Date();
  const hoursByUser = new Map<string, number>();
  for (const e of entries) {
    hoursByUser.set(e.userId, (hoursByUser.get(e.userId) ?? 0) + dur(e.start, e.end ?? now));
  }
  const timesheetByUser = new Map(timesheets.map((t) => [t.userId, t]));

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
            <Link href={`/approvals?w=${prevWeek}`} className="btn-ghost">← Prev</Link>
            <Link href={`/approvals?w=${nextWeek}`} className="btn-ghost">Next →</Link>
          </div>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((u) => {
            const timesheet = timesheetByUser.get(u.id);
            const status = timesheet?.status ?? "OPEN";
            const hours = hoursByUser.get(u.id) ?? 0;

            return (
              <li key={u.id} className="py-3 flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3 min-w-0">
                  <Avatar name={u.name} avatarUrl={u.avatarUrl} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{u.name}</p>
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[status]}`}>
                        {status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{formatHours(hours)} logged</p>
                    {timesheet?.comment && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {timesheet.reviewer ? `${timesheet.reviewer.name}: ` : ""}
                        &ldquo;{timesheet.comment}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {status === "SUBMITTED" && timesheet && <ApprovalForm timesheetId={timesheet.id} />}
                  {status === "APPROVED" && timesheet && (
                    <form action={reopenTimesheetAction.bind(null, timesheet.id)}>
                      <button type="submit" className="btn-ghost">Reopen</button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Time off requests</h2>
        {timeOffRequests.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No pending requests.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {timeOffRequests.map((r) => (
              <li key={r.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <Avatar name={r.user.name} avatarUrl={r.user.avatarUrl} />
                  <div>
                    <p className="text-sm font-medium flex items-center gap-2">
                      {r.user.name}
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${TIME_OFF_STATUS_STYLE[r.status]}`}>
                        {r.status}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: r.type.color }} />
                      {r.type.name} · {ymd(r.startDate, offsetMin)}
                      {r.startHalfDay ? " (half)" : ""} – {ymd(r.endDate, offsetMin)}
                      {r.endHalfDay ? " (half)" : ""}
                      {r.note ? ` · ${r.note}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <form action={approveTimeOffRequestAction.bind(null, r.id)}>
                    <button type="submit" className="btn">Approve</button>
                  </form>
                  <form action={rejectTimeOffRequestAction.bind(null, r.id)}>
                    <button type="submit" className="btn-danger">Reject</button>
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
