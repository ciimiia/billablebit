import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, ymd, hhmm, dur, formatHours } from "@/lib/tz";
import { buildWhere } from "@/lib/reportQuery";
import { resolveAmount, amountForHours, type RateRow } from "@/lib/rates";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

function addCents(map: Map<string, number>, currency: string, cents: number) {
  map.set(currency, (map.get(currency) ?? 0) + cents);
}

function formatCurrencyMap(map: Map<string, number>): string {
  if (map.size === 0) return "–";
  return [...map.entries()].map(([currency, cents]) => formatMoney(cents, currency)).join(" + ");
}

/** Profit per currency = billable - cost, only for currencies present in the billable map. */
function profitMap(billable: Map<string, number>, cost: Map<string, number>): Map<string, number> {
  const profit = new Map<string, number>();
  for (const [currency, cents] of billable) {
    profit.set(currency, cents - (cost.get(currency) ?? 0));
  }
  return profit;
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
  }>;
}) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const offsetMin = await getOffsetMinutes();
  const filters = await searchParams;
  const where = buildWhere(filters, offsetMin, admin.organizationId);

  const [entries, users, projects, clients, tags, organization, billRates, costRates] = await Promise.all([
    prisma.timeEntry.findMany({
      where,
      include: { user: true, project: { include: { client: true } }, task: true, tags: true },
      orderBy: { start: "desc" },
    }),
    prisma.user.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.project.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.client.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ where: { organizationId: admin.organizationId }, orderBy: { name: "asc" } }),
    prisma.organization.findUnique({ where: { id: admin.organizationId } }),
    prisma.billRate.findMany({ where: { organizationId: admin.organizationId } }),
    prisma.costRate.findMany({ where: { organizationId: admin.organizationId } }),
  ]);

  const defaultCurrency = organization?.defaultCurrency ?? "USD";
  const billRateRows: RateRow[] = billRates;
  const costRateRows: RateRow[] = costRates;

  const now = new Date();
  const hoursOf = (e: { start: Date; end: Date | null }) => dur(e.start, e.end ?? now);

  type EmployeeTotals = { name: string; hours: number; billable: Map<string, number>; cost: Map<string, number> };
  const byEmployee = new Map<string, EmployeeTotals>();
  const orgBillable = new Map<string, number>();
  const orgCost = new Map<string, number>();
  let orgHours = 0;

  const rowAmounts = entries.map((e) => {
    const hours = hoursOf(e);
    const bill = resolveAmount(billRateRows, e.userId, e.projectId, e.start, defaultCurrency);
    const cost = resolveAmount(costRateRows, e.userId, e.projectId, e.start, defaultCurrency);
    const billableCents = e.billable ? amountForHours(hours, bill) : 0;
    const costCents = amountForHours(hours, cost);

    const emp = byEmployee.get(e.userId) ?? { name: e.user.name, hours: 0, billable: new Map(), cost: new Map() };
    emp.hours += hours;
    if (e.billable) addCents(emp.billable, bill.currency, billableCents);
    addCents(emp.cost, cost.currency, costCents);
    byEmployee.set(e.userId, emp);

    orgHours += hours;
    if (e.billable) addCents(orgBillable, bill.currency, billableCents);
    addCents(orgCost, cost.currency, costCents);

    return { hours, bill, cost, billableCents, costCents };
  });

  const orgProfit = profitMap(orgBillable, orgCost);

  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v) as [string, string][]
  ).toString();

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link href="/reports/monthly" className="btn-ghost">Monthly targets →</Link>
      </div>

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
          <div className="min-w-[160px]">
            <label className="label" htmlFor="billable">Billable</label>
            <select id="billable" name="billable" defaultValue={filters.billable ?? ""} className="inp">
              <option value="">All entries</option>
              <option value="true">Billable only</option>
              <option value="false">Non-billable only</option>
            </select>
          </div>
          <button type="submit" className="btn">Filter</button>
          <a href={`/api/csv${exportQuery ? `?${exportQuery}` : ""}`} className="btn-ghost">
            Export CSV
          </a>
        </form>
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
                <th className="py-2 pr-3 font-medium">Billable</th>
                <th className="py-2 pr-3 font-medium text-right">Amount</th>
                <th className="py-2 pr-3 font-medium">Tags</th>
                <th className="py-2 pl-3 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={e.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2 pr-3">{e.user.name}</td>
                  <td className="py-2 pr-3">{e.project?.client?.name ?? "–"}</td>
                  <td className="py-2 pr-3">{e.project?.name ?? "–"}</td>
                  <td className="py-2 pr-3">{e.task?.name ?? "–"}</td>
                  <td className="py-2 pr-3">{ymd(e.start, offsetMin)}</td>
                  <td className="py-2 pr-3">{hhmm(e.start, offsetMin)}</td>
                  <td className="py-2 pr-3">{e.end ? hhmm(e.end, offsetMin) : "running"}</td>
                  <td className="py-2 pr-3 text-right">{formatHours(rowAmounts[i].hours)}</td>
                  <td className="py-2 pr-3">{e.billable ? "✓" : "–"}</td>
                  <td className="py-2 pr-3 text-right">
                    {e.billable ? formatMoney(rowAmounts[i].billableCents, rowAmounts[i].bill.currency) : "–"}
                  </td>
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
