import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, parse, ymd } from "@/lib/tz";
import { countRequestDays } from "@/lib/timeOff";
import { archiveTimeOffTypeAction, restoreTimeOffTypeAction, deleteHolidayAction } from "./actions";
import RequestTimeOffForm from "./RequestTimeOffForm";
import TimeOffTypeForm from "./TimeOffTypeForm";
import HolidayForm from "./HolidayForm";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  PENDING: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  APPROVED: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
  REJECTED: "text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10",
};

function fmtDays(n: number): string {
  return n % 1 === 0 ? `${n}` : n.toFixed(1);
}

export default async function TimeOffPage() {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const now = new Date();
  const year = Number(ymd(now, offsetMin).slice(0, 4));
  const yearStart = parse(`${year}-01-01`, "00:00", offsetMin);
  const yearEnd = parse(`${year}-12-31`, "23:59", offsetMin);

  const [types, myRequests, yearApproved, holidays, members] = await Promise.all([
    prisma.timeOffType.findMany({
      where: { organizationId: user.organizationId },
      orderBy: [{ archived: "asc" }, { name: "asc" }],
    }),
    prisma.timeOffRequest.findMany({
      where: { userId: user.id },
      include: { type: true, reviewer: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.timeOffRequest.findMany({
      where: { organizationId: user.organizationId, status: "APPROVED", startDate: { gte: yearStart, lte: yearEnd } },
      select: { userId: true, typeId: true, startDate: true, endDate: true, startHalfDay: true, endHalfDay: true },
    }),
    prisma.holiday.findMany({ where: { organizationId: user.organizationId }, orderBy: { date: "asc" } }),
    user.role === "ADMIN"
      ? prisma.user.findMany({ where: { organizationId: user.organizationId }, orderBy: { name: "asc" } })
      : Promise.resolve([]),
  ]);

  const activeTypes = types.filter((t) => !t.archived);

  const usedByUserType = new Map<string, number>();
  for (const r of yearApproved) {
    const key = `${r.userId}:${r.typeId}`;
    usedByUserType.set(
      key,
      (usedByUserType.get(key) ?? 0) + countRequestDays(r.startDate, r.endDate, r.startHalfDay, r.endHalfDay)
    );
  }

  function remaining(userId: string, type: { id: string; annualAllowanceDays: number }) {
    const used = usedByUserType.get(`${userId}:${type.id}`) ?? 0;
    return type.annualAllowanceDays - used;
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">Remaining allowance ({year})</h2>
        {activeTypes.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No time off types set up yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {activeTypes.map((t) => (
              <div key={t.id}>
                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.color }} />
                  {t.name}
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {fmtDays(remaining(user.id, t))} days
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Request time off</h2>
        {activeTypes.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Ask an admin to set up a time off type first.</p>
        ) : (
          <RequestTimeOffForm types={activeTypes} />
        )}
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">My requests</h2>
        {myRequests.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No requests yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {myRequests.map((r) => (
              <li key={r.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-medium flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: r.type.color }} />
                    {r.type.name}
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[r.status]}`}>
                      {r.status}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ymd(r.startDate, offsetMin)}
                    {r.startHalfDay ? " (half day)" : ""}
                    {" – "}
                    {ymd(r.endDate, offsetMin)}
                    {r.endHalfDay ? " (half day)" : ""}
                    {r.note ? ` · ${r.note}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {user.role === "ADMIN" && (
        <>
          <div className="card overflow-x-auto">
            <h2 className="font-medium mb-3">Team allowances ({year})</h2>
            {activeTypes.length === 0 || members.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Nothing to show yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">Employee</th>
                    {activeTypes.map((t) => (
                      <th key={t.id} className="py-2 px-2 font-medium text-right">{t.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-3">{m.name}</td>
                      {activeTypes.map((t) => (
                        <td key={t.id} className="py-2 px-2 text-right">{fmtDays(remaining(m.id, t))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card space-y-4">
            <div>
              <h2 className="font-medium mb-3">New time off type</h2>
              <TimeOffTypeForm />
            </div>
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <h2 className="font-medium mb-3">Time off types</h2>
              {types.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No types yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {types.map((t) => (
                    <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                      <span className={`flex items-center gap-2 ${t.archived ? "text-slate-400 dark:text-slate-600 line-through" : ""}`}>
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                        {t.name}
                        <span className="text-slate-400 dark:text-slate-500 font-normal">
                          {" "}— {fmtDays(t.annualAllowanceDays)} days/yr{t.paid ? "" : " · unpaid"}
                        </span>
                      </span>
                      {t.archived ? (
                        <form action={restoreTimeOffTypeAction.bind(null, t.id)}>
                          <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Restore</button>
                        </form>
                      ) : (
                        <form action={archiveTimeOffTypeAction.bind(null, t.id)}>
                          <button type="submit" className="btn-danger">Archive</button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card space-y-4">
            <div>
              <h2 className="font-medium mb-3">New holiday</h2>
              <HolidayForm />
            </div>
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <h2 className="font-medium mb-3">Holidays</h2>
              {holidays.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No holidays yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {holidays.map((h) => (
                    <li key={h.id} className="py-2.5 flex items-center justify-between gap-3">
                      <span>{ymd(h.date, offsetMin)} — {h.name}</span>
                      <form action={deleteHolidayAction.bind(null, h.id)}>
                        <button type="submit" className="btn-danger">Delete</button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
