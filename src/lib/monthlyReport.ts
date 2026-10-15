import "server-only";
import { prisma } from "@/lib/db";
import { parse, startOfWeek, startOfDay, dur } from "@/lib/tz";
import { countRequestDays, isWeekday } from "@/lib/timeOff";

const DAY_MS = 86400000;

export type MonthlyStatus = "WITHIN" | "UNDER" | "OVER";

export type MonthlyRow = {
  userId: string;
  name: string;
  target: number;
  tracked: number;
  difference: number;
  percent: number | null;
  status: MonthlyStatus;
  workdaysTotal: number;
  workdaysRemaining: number;
  projectedTotal: number;
};

export type MonthlyReport = {
  rows: MonthlyRow[];
  monthStart: Date;
  monthEnd: Date;
  tolerancePercent: number;
  totals: { target: number; tracked: number; difference: number; percent: number | null };
  counts: { within: number; under: number; over: number };
};

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

/** The fiscal month [start, end) for `year`/`month` (1-12), shifted by the org's fiscal day-of-month. */
export function fiscalMonthRange(year: number, month: number, fiscalDay: number, offsetMin: number) {
  const start = parse(`${year}-${pad(month)}-${pad(fiscalDay)}`, "00:00", offsetMin);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const end = parse(`${nextYear}-${pad(nextMonth)}-${pad(fiscalDay)}`, "00:00", offsetMin);
  return { start, end };
}

function countWeekdays(start: Date, end: Date): number {
  let count = 0;
  for (let t = start.getTime(); t < end.getTime(); t += DAY_MS) {
    if (isWeekday(new Date(t))) count++;
  }
  return count;
}

/**
 * Blends successive EmploymentTarget rows across the month, weighting each by the fraction
 * of the month it was in effect. A target whose validFrom falls mid-month naturally prorates
 * a partial first month (no earlier target => 0 before it); a later target (e.g. monthlyHours
 * 0 on termination) prorates a partial last month the same way.
 */
function proratedTarget(
  targets: { monthlyHours: number; validFrom: Date }[],
  monthStart: Date,
  monthEnd: Date
): number {
  const sorted = [...targets].sort((a, b) => a.validFrom.getTime() - b.validFrom.getTime());
  const totalMs = monthEnd.getTime() - monthStart.getTime();
  if (totalMs <= 0) return 0;

  let total = 0;
  for (let i = 0; i < sorted.length; i++) {
    const seg = sorted[i];
    if (seg.validFrom.getTime() >= monthEnd.getTime()) continue;

    const segStart = seg.validFrom.getTime() > monthStart.getTime() ? seg.validFrom : monthStart;
    const next = sorted[i + 1];
    const segEnd = next && next.validFrom.getTime() < monthEnd.getTime() ? next.validFrom : monthEnd;
    if (segStart.getTime() >= segEnd.getTime()) continue;

    const fraction = (segEnd.getTime() - segStart.getTime()) / totalMs;
    total += seg.monthlyHours * fraction;
  }
  return total;
}

/** Days a time off request consumes inside [rangeStart, rangeEnd), clipping half-day flags that no longer land on a real boundary. */
function clippedTimeOffDays(
  r: { startDate: Date; endDate: Date; startHalfDay: boolean; endHalfDay: boolean },
  rangeStart: Date,
  rangeEnd: Date
): number {
  const rangeLastDay = new Date(rangeEnd.getTime() - DAY_MS);
  const effectiveStart = r.startDate.getTime() < rangeStart.getTime() ? rangeStart : r.startDate;
  const effectiveEnd = r.endDate.getTime() > rangeLastDay.getTime() ? rangeLastDay : r.endDate;
  if (effectiveStart.getTime() > effectiveEnd.getTime()) return 0;

  const startHalf = effectiveStart.getTime() === r.startDate.getTime() && r.startHalfDay;
  const endHalf = effectiveEnd.getTime() === r.endDate.getTime() && r.endHalfDay;
  return countRequestDays(effectiveStart, effectiveEnd, startHalf, endHalf);
}

function classify(tracked: number, target: number, tolerancePercent: number): MonthlyStatus {
  if (target <= 0) return tracked > 0 ? "OVER" : "WITHIN";
  const toleranceAbs = (target * tolerancePercent) / 100;
  const diff = tracked - target;
  if (diff < -toleranceAbs) return "UNDER";
  if (diff > toleranceAbs) return "OVER";
  return "WITHIN";
}

export async function computeMonthlyReport(params: {
  organizationId: string;
  year: number;
  month: number;
  offsetMin: number;
  approvedOnly: boolean;
  userId?: string;
}): Promise<MonthlyReport> {
  const { organizationId, year, month, offsetMin, approvedOnly, userId } = params;

  const organization = await prisma.organization.findUnique({ where: { id: organizationId } });
  const tolerancePercent = organization?.tolerancePercent ?? 10;
  const fiscalDay = organization?.fiscalMonthStartDay ?? 1;

  const { start: monthStart, end: monthEnd } = fiscalMonthRange(year, month, fiscalDay, offsetMin);
  const weekBufferStart = startOfWeek(monthStart, offsetMin);

  const [users, targets, entries, timesheets, timeOffRequests, holidays] = await Promise.all([
    prisma.user.findMany({ where: { organizationId, ...(userId ? { id: userId } : {}) }, orderBy: { name: "asc" } }),
    prisma.employmentTarget.findMany({
      where: { organizationId, validFrom: { lt: monthEnd }, ...(userId ? { userId } : {}) },
    }),
    prisma.timeEntry.findMany({
      where: { organizationId, start: { gte: monthStart, lt: monthEnd }, ...(userId ? { userId } : {}) },
      select: { userId: true, start: true, end: true },
    }),
    approvedOnly
      ? prisma.timesheet.findMany({
          where: {
            organizationId,
            status: "APPROVED",
            weekStart: { gte: weekBufferStart, lt: monthEnd },
            ...(userId ? { userId } : {}),
          },
          select: { userId: true, weekStart: true },
        })
      : Promise.resolve([]),
    prisma.timeOffRequest.findMany({
      where: {
        organizationId,
        status: "APPROVED",
        startDate: { lt: monthEnd },
        endDate: { gte: monthStart },
        ...(userId ? { userId } : {}),
      },
      select: { userId: true, startDate: true, endDate: true, startHalfDay: true, endHalfDay: true },
    }),
    prisma.holiday.findMany({ where: { organizationId, date: { gte: monthStart, lt: monthEnd } } }),
  ]);

  const now = new Date();
  const weekdaysInMonth = countWeekdays(monthStart, monthEnd);
  const holidayWeekdayCount = holidays.filter((h) => isWeekday(h.date)).length;
  const approvedWeeks = new Set(timesheets.map((t) => `${t.userId}:${t.weekStart.getTime()}`));

  // "Today" clipped into [monthStart, monthEnd]: days up to and including today count as elapsed.
  const todayStart = startOfDay(now, offsetMin);
  const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
  const elapsedBoundary = tomorrowStart < monthStart ? monthStart : tomorrowStart > monthEnd ? monthEnd : tomorrowStart;
  const workdaysElapsed = countWeekdays(monthStart, elapsedBoundary);
  const workdaysRemainingRaw = countWeekdays(elapsedBoundary, monthEnd);
  const holidaysRemaining = holidays.filter(
    (h) => isWeekday(h.date) && h.date.getTime() >= elapsedBoundary.getTime()
  ).length;

  const rows: MonthlyRow[] = users.map((u) => {
    const userTargets = targets.filter((t) => t.userId === u.id);
    const prorated = proratedTarget(userTargets, monthStart, monthEnd);
    const hoursPerWorkday = weekdaysInMonth > 0 ? prorated / weekdaysInMonth : 0;

    const userTimeOffDays = timeOffRequests
      .filter((r) => r.userId === u.id)
      .reduce((sum, r) => sum + clippedTimeOffDays(r, monthStart, monthEnd), 0);

    const reducedDays = userTimeOffDays + holidayWeekdayCount;
    const target = Math.max(0, prorated - reducedDays * hoursPerWorkday);

    const userEntries = entries.filter((e) => {
      if (e.userId !== u.id) return false;
      if (!approvedOnly) return true;
      const weekStart = startOfWeek(e.start, offsetMin);
      return approvedWeeks.has(`${u.id}:${weekStart.getTime()}`);
    });

    const tracked = userEntries.reduce((sum, e) => sum + dur(e.start, e.end ?? now), 0);
    const difference = tracked - target;
    const percent = target > 0 ? (tracked / target) * 100 : null;
    const status = classify(tracked, target, tolerancePercent);

    const userTimeOffRemaining = timeOffRequests
      .filter((r) => r.userId === u.id)
      .reduce((sum, r) => sum + clippedTimeOffDays(r, elapsedBoundary, monthEnd), 0);
    const workdaysRemaining = Math.max(0, workdaysRemainingRaw - holidaysRemaining - userTimeOffRemaining);

    const dailyPace = workdaysElapsed > 0 ? tracked / workdaysElapsed : hoursPerWorkday;
    const projectedTotal = tracked + dailyPace * workdaysRemaining;

    return {
      userId: u.id,
      name: u.name,
      target,
      tracked,
      difference,
      percent,
      status,
      workdaysTotal: weekdaysInMonth,
      workdaysRemaining,
      projectedTotal,
    };
  });

  const targetTotal = rows.reduce((s, r) => s + r.target, 0);
  const trackedTotal = rows.reduce((s, r) => s + r.tracked, 0);
  const totals = {
    target: targetTotal,
    tracked: trackedTotal,
    difference: trackedTotal - targetTotal,
    percent: targetTotal > 0 ? (trackedTotal / targetTotal) * 100 : null,
  };

  const counts = {
    within: rows.filter((r) => r.status === "WITHIN").length,
    under: rows.filter((r) => r.status === "UNDER").length,
    over: rows.filter((r) => r.status === "OVER").length,
  };

  return { rows, monthStart, monthEnd, tolerancePercent, totals, counts };
}
