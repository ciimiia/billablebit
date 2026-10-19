import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, formatHours } from "@/lib/tz";
import { computeReportRows } from "@/lib/reportRows";
import { computeReportChartData } from "@/lib/reportAggregates";
import { formatMoney } from "@/lib/money";
import { deleteSavedReportFilterAction } from "./actions";
import SaveFilterForm from "./SaveFilterForm";
import BarChartList from "@/components/BarChartList";
import Avatar from "@/components/Avatar";

export const dynamic = "force-dynamic";

function addCents(map: Map<string, number>, currency: string, cents: number) {
  map.set(currency, (map.get(currency) ?? 0) + cents);
}

function formatCurrencyMap(map: Map<string, number>): string {
  if (map.size === 0) return "–";
  return [...map.entries()].map(([currency, cents]) => formatMoney(cents, currency)).join(" + ");
}

function profitMap(billable: Map<string, number>, cost: Map<string, number>): Map<string, number> {
  const profit = new Map<string, number>();
  for (const [currency, cents] of billable) {
    profit.set(currency, cents - (cost.get(currency) ?? 0));
  }
  return profit;
}

function paramsToQuery(params: unknown): string {
  if (!params || typeof params !== "object") return "";
  const entries = Object.entries(params as Record<string, unknown>).filter(([, v]) => typeof v === "string" && v);
  return new URLSearchParams(entries as [string, string][]).toString();
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    userId?: string;
    projectId?: string;
    clientId?: string;
    tagId?: string;
    billable?: string;
    view?: string;
  }>;
}) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const offsetMin = await getOffsetMinutes();
  const filters = await searchParams;
  const view = filters.view === "detailed" ? "detailed" : "summary";

  const [users, projects, clients, tags, savedFilters, { rows }, chartData] = await Promise.all([
    prisma.user.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.project.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.client.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.savedReportFilter.findMany({ where: { organizationId: admin.organizationId }, orderBy: { createdAt: "desc" } }),
    computeReportRows(filters, offsetMin, admin.organizationId),
    computeReportChartData(filters, offsetMin, admin.organizationId),
  ]);

  type EmployeeTotals = { name: string; hours: number; billable: Map<string, number>; cost: Map<string, number> };
  const byEmployee = new Map<string, EmployeeTotals>();
  const orgBillable = new Map<string, number>();
  const orgCost = new Map<string, number>();
  let orgHours = 0;

  for (const r of rows) {
    const emp = byEmployee.get(r.employeeName) ?? { name: r.employeeName, hours: 0, billable: new Map(), cost: new Map() };
    emp.hours += r.hours;
    if (r.billable) addCents(emp.billable, r.currency, r.billAmountCents);
    addCents(emp.cost, r.currency, r.costAmountCents);
    byEmployee.set(r.employeeName, emp);

    orgHours += r.hours;
    if (r.billable) addCents(orgBillable, r.currency, r.billAmountCents);
    addCents(orgCost, r.currency, r.costAmountCents);
  }

  const orgProfit = profitMap(orgBillable, orgCost);

  const exportQuery = new URLSearchParams(
    Object.entries(filters)
      .filter(([k, v]) => k !== "view" && v)
      .map(([k, v]) => [k, v as string])
  ).toString();

  const viewHref = (v: "summary" | "detailed") => {
    const q = new URLSearchParams(Object.entries(filters).filter(([, val]) => val) as [string, string][]);
    q.set("view", v);
    return `/reports?${q.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link href="/reports/monthly" className="btn-ghost">Monthly targets →</Link>
      </div>

      <div className="card">
        <form className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="view" value={view} />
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
          <div className="min-w-[160px]">
            <label className="label" htmlFor="billable">Billable</label>
            <select id="billable" name="billable" defaultValue={filters.billable ?? ""} className="inp">
              <option value="">All entries</option>
              <option value="true">Billable only</option>
              <option value="false">Non-billable only</option>
            </select>
          </div>
          <button type="submit" className="btn">Filter</button>
          <a href={`/api/csv${exportQuery ? `?${exportQuery}` : ""}`} className="btn-ghost">CSV</a>
          <a href={`/api/xlsx${exportQuery ? `?${exportQuery}` : ""}`} className="btn-ghost">Excel</a>
          <a href={`/api/pdf${exportQuery ? `?${exportQuery}` : ""}`} className="btn-ghost">PDF</a>
        </form>
      </div>

      <div className="card space-y-3">
        <h2 className="font-medium">Saved filters</h2>
        <SaveFilterForm />
        {savedFilters.length > 0 && (
          <ul className="flex flex-wrap gap-2 pt-1">
            {savedFilters.map((f) => (
              <li key={f.id} className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 pl-3 pr-1.5 py-1 text-sm">
                <Link href={`/reports?${paramsToQuery(f.params)}`} className="hover:underline">{f.name}</Link>
                <form action={deleteSavedReportFilterAction.bind(null, f.id)}>
                  <button type="submit" className="text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 px-1 text-xs" aria-label={`Delete ${f.name}`}>
                    ×
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800">
        {(["summary", "detailed"] as const).map((v) => (
          <Link
            key={v}
            href={viewHref(v)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              view === v
                ? "border-orange-600 text-orange-700 dark:border-orange-400 dark:text-orange-400"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            {v === "summary" ? "Summary" : "Detailed"}
          </Link>
        ))}
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Summary</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Hours</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(orgHours)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Billable</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatCurrencyMap(orgBillable)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Cost</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatCurrencyMap(orgCost)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Profit</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatCurrencyMap(orgProfit)}</p>
          </div>
        </div>
      </div>

      {view === "summary" ? (
        <div className="card space-y-8">
          <BarChartList
            title="Hours by project"
            items={chartData.byProject.map((p) => ({ label: p.projectName, value: p.hours }))}
            formatValue={formatHours}
          />
          <BarChartList
            title="Hours by employee"
            items={chartData.byEmployee.map((e) => ({ label: e.userName, value: e.hours }))}
            formatValue={formatHours}
          />
          <BarChartList
            title="Billable vs non-billable"
            items={[
              { label: "Billable", value: chartData.billableSplit.billableHours, color: "#22c55e" },
              { label: "Non-billable", value: chartData.billableSplit.nonBillableHours, color: "#94a3b8" },
            ]}
            formatValue={formatHours}
          />
        </div>
      ) : (
        <>
          <div className="card">
            <h2 className="font-medium mb-3">Per-employee totals</h2>
            {byEmployee.size === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No entries match these filters.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...byEmployee.values()].map((e) => (
                  <li key={e.name} className="py-2.5 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-sm font-medium">{e.name}</span>
                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span>{formatHours(e.hours)}</span>
                      <span>Billable {formatCurrencyMap(e.billable)}</span>
                      <span>Cost {formatCurrencyMap(e.cost)}</span>
                      <span>Profit {formatCurrencyMap(profitMap(e.billable, e.cost))}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card overflow-x-auto">
            <h2 className="font-medium mb-3">Entries</h2>
            {rows.length === 0 ? (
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
                    <th className="py-2 pr-3 font-medium">Billable</th>
                    <th className="py-2 pr-3 font-medium text-right">Amount</th>
                    <th className="py-2 pr-3 font-medium">Tags</th>
                    <th className="py-2 pl-3 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-3">
                        <span className="flex items-center gap-2">
                          <Avatar name={r.employeeName} avatarUrl={r.employeeAvatarUrl} size="sm" />
                          {r.employeeName}
                        </span>
                      </td>
                      <td className="py-2 pr-3">{r.clientName || "–"}</td>
                      <td className="py-2 pr-3">{r.projectName || "–"}</td>
                      <td className="py-2 pr-3">{r.taskName || "–"}</td>
                      <td className="py-2 pr-3">{r.date}</td>
                      <td className="py-2 pr-3">{r.start}</td>
                      <td className="py-2 pr-3">{r.end || "running"}</td>
                      <td className="py-2 pr-3 text-right">{formatHours(r.hours)}</td>
                      <td className="py-2 pr-3">{r.billable ? "✓" : "–"}</td>
                      <td className="py-2 pr-3 text-right">{r.billable ? formatMoney(r.billAmountCents, r.currency) : "–"}</td>
                      <td className="py-2 pr-3">
                        {r.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {r.tags.map((t, j) => (
                              <span key={j} className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pl-3 text-slate-500 dark:text-slate-400">{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
