import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, ymd, formatHours } from "@/lib/tz";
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

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

export default async function MonthlyTargetsReportPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; approvedOnly?: string; outOfRangeOnly?: string }>;
}) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const offsetMin = await getOffsetMinutes();
  const { m, approvedOnly: approvedOnlyParam, outOfRangeOnly: outOfRangeOnlyParam } = await searchParams;

  const defaultYm = ymd(new Date(), offsetMin).slice(0, 7);
  const ym = m ?? defaultYm;
  const [year, month] = ym.split("-").map(Number);

  const approvedOnly = approvedOnlyParam === "true";
  const outOfRangeOnly = outOfRangeOnlyParam === "true";

  const report = await computeMonthlyReport({
    organizationId: admin.organizationId,
    year,
    month,
    offsetMin,
    approvedOnly,
  });

  const visibleRows = outOfRangeOnly ? report.rows.filter((r) => r.status !== "WITHIN") : report.rows;

  const prevYm = month === 1 ? `${year - 1}-12` : `${year}-${pad(month - 1)}`;
  const nextYm = month === 12 ? `${year + 1}-01` : `${year}-${pad(month + 1)}`;

  const csvQuery = new URLSearchParams({
    m: ym,
    ...(approvedOnly ? { approvedOnly: "true" } : {}),
  }).toString();

  return (
    <div className="space-y-6">
      <div className="card">
        <form className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="m">Month</label>
            <input id="m" name="m" type="month" defaultValue={ym} className="inp" />
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              name="approvedOnly"
              value="true"
              defaultChecked={approvedOnly}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
            />
            Approved weeks only
          </label>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              name="outOfRangeOnly"
              value="true"
              defaultChecked={outOfRangeOnly}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
            />
            Show only out of range
          </label>
          <button type="submit" className="btn">Filter</button>
          <Link
            href={`/reports/monthly?m=${prevYm}${approvedOnly ? "&approvedOnly=true" : ""}${outOfRangeOnly ? "&outOfRangeOnly=true" : ""}`}
            className="btn-ghost"
          >
            ← Prev
          </Link>
          <Link
            href={`/reports/monthly?m=${nextYm}${approvedOnly ? "&approvedOnly=true" : ""}${outOfRangeOnly ? "&outOfRangeOnly=true" : ""}`}
            className="btn-ghost"
          >
            Next →
          </Link>
          <a href={`/api/csv/monthly?${csvQuery}`} className="btn-ghost">Export CSV</a>
        </form>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Summary</h2>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Target</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(report.totals.target)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Tracked</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(report.totals.tracked)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Difference</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(report.totals.difference)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Percent</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {report.totals.percent === null ? "–" : `${fmt(report.totals.percent)}%`}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Under</p>
            <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-400">{report.counts.under}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Over</p>
            <p className="mt-1 text-lg font-semibold text-red-600 dark:text-red-400">{report.counts.over}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
          Tolerance: ±{report.tolerancePercent}% · {report.counts.within} within range
        </p>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="font-medium mb-3">Employees</h2>
        {visibleRows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No employees match these filters.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Employee</th>
                <th className="py-2 pr-3 font-medium text-right">Target</th>
                <th className="py-2 pr-3 font-medium text-right">Tracked</th>
                <th className="py-2 pr-3 font-medium text-right">Difference</th>
                <th className="py-2 pr-3 font-medium text-right">Percent</th>
                <th className="py-2 pl-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr key={r.userId} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2 pr-3">{r.name}</td>
                  <td className="py-2 pr-3 text-right">{formatHours(r.target)}</td>
                  <td className="py-2 pr-3 text-right">{formatHours(r.tracked)}</td>
                  <td className="py-2 pr-3 text-right">{formatHours(r.difference)}</td>
                  <td className="py-2 pr-3 text-right">{r.percent === null ? "–" : `${fmt(r.percent)}%`}</td>
                  <td className="py-2 pl-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
