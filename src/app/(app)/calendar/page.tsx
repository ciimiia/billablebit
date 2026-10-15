import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, parse, ymd, addDays, startOfWeek, weekdayLabel } from "@/lib/tz";

export const dynamic = "force-dynamic";

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();
  const { m } = await searchParams;

  const now = new Date();
  const [year, month] = m
    ? m.split("-").map(Number)
    : ymd(now, offsetMin).slice(0, 7).split("-").map(Number);

  const monthStart = parse(`${year}-${pad(month)}-01`, "00:00", offsetMin);
  const nextMonthYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextMonthStart = parse(`${nextMonthYear}-${pad(nextMonth)}-01`, "00:00", offsetMin);
  const lastDayOfMonth = addDays(nextMonthStart, -1);

  const gridStart = startOfWeek(monthStart, offsetMin);
  const gridEnd = addDays(startOfWeek(lastDayOfMonth, offsetMin), 7);

  const weeks: Date[][] = [];
  for (let t = gridStart; t < gridEnd; t = addDays(t, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(t, i)));
  }

  const [requests, holidays] = await Promise.all([
    prisma.timeOffRequest.findMany({
      where: {
        organizationId: user.organizationId,
        status: "APPROVED",
        startDate: { lt: gridEnd },
        endDate: { gte: gridStart },
      },
      include: { user: true, type: true },
    }),
    prisma.holiday.findMany({
      where: { organizationId: user.organizationId, date: { gte: gridStart, lt: gridEnd } },
    }),
  ]);

  type Chip = { label: string; color: string };
  const chipsByDay = new Map<string, Chip[]>();

  function addChip(day: Date, chip: Chip) {
    const key = ymd(day, offsetMin);
    const list = chipsByDay.get(key) ?? [];
    list.push(chip);
    chipsByDay.set(key, list);
  }

  for (const h of holidays) {
    addChip(h.date, { label: h.name, color: "#ef4444" });
  }

  for (const r of requests) {
    for (let t = r.startDate.getTime(); t <= r.endDate.getTime(); t += 86400000) {
      const day = new Date(t);
      if (day < gridStart || day >= gridEnd) continue;
      const half = (t === r.startDate.getTime() && r.startHalfDay) || (t === r.endDate.getTime() && r.endHalfDay);
      addChip(day, { label: `${r.user.name} — ${r.type.name}${half ? " (half)" : ""}`, color: r.type.color });
    }
  }

  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const prevParam = month === 1 ? `${year - 1}-12` : `${year}-${pad(month - 1)}`;
  const nextParam = month === 12 ? `${year + 1}-01` : `${year}-${pad(month + 1)}`;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-medium">{monthLabel}</h2>
          <div className="flex gap-2">
            <Link href={`/calendar?m=${prevParam}`} className="btn-ghost">← Prev</Link>
            <Link href={`/calendar?m=${nextParam}`} className="btn-ghost">Next →</Link>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px text-xs">
          {weeks[0].map((d) => (
            <div key={d.toISOString()} className="pb-1 text-center font-medium text-slate-500 dark:text-slate-400">
              {weekdayLabel(d, offsetMin)}
            </div>
          ))}
          {weeks.flat().map((d) => {
            const key = ymd(d, offsetMin);
            const inMonth = d >= monthStart && d < nextMonthStart;
            const chips = chipsByDay.get(key) ?? [];
            return (
              <div
                key={key}
                className={`min-h-[84px] p-1.5 border border-slate-100 dark:border-slate-800 rounded-md ${
                  inMonth ? "" : "bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-600"
                }`}
              >
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{key.slice(8, 10)}</p>
                <div className="mt-1 space-y-0.5">
                  {chips.map((c, i) => (
                    <p
                      key={i}
                      className="truncate rounded px-1 py-0.5 text-[10px] text-white"
                      style={{ backgroundColor: c.color }}
                      title={c.label}
                    >
                      {c.label}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
