import "server-only";
import { prisma } from "@/lib/db";
import { ymd, hhmm, dur } from "@/lib/tz";
import { buildWhere, type ReportFilters } from "@/lib/reportQuery";
import { resolveAmount, amountForHours, type RateRow } from "@/lib/rates";

export type ReportRow = {
  employeeName: string;
  employeeEmail: string;
  employeeAvatarUrl: string | null;
  clientName: string;
  projectName: string;
  taskName: string;
  date: string;
  start: string;
  end: string;
  hours: number;
  billable: boolean;
  billAmountCents: number;
  costAmountCents: number;
  currency: string;
  tags: string[];
  note: string;
};

/** The filtered, rate-resolved rows behind every report view and export (CSV/Excel/PDF/detailed table). */
export async function computeReportRows(
  filters: ReportFilters,
  offsetMin: number,
  organizationId: string
): Promise<{ rows: ReportRow[]; defaultCurrency: string }> {
  const where = buildWhere(filters, offsetMin, organizationId);

  const [entries, organization, billRates, costRates] = await Promise.all([
    prisma.timeEntry.findMany({
      where,
      include: { user: true, project: { include: { client: true } }, task: true, tags: true },
      orderBy: { start: "asc" },
    }),
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.billRate.findMany({ where: { organizationId } }),
    prisma.costRate.findMany({ where: { organizationId } }),
  ]);

  const defaultCurrency = organization?.defaultCurrency ?? "USD";
  const billRateRows: RateRow[] = billRates;
  const costRateRows: RateRow[] = costRates;
  const now = new Date();

  const rows: ReportRow[] = entries.map((e) => {
    const hours = dur(e.start, e.end ?? now);
    const bill = resolveAmount(billRateRows, e.userId, e.projectId, e.start, defaultCurrency);
    const cost = resolveAmount(costRateRows, e.userId, e.projectId, e.start, defaultCurrency);

    return {
      employeeName: e.user.name,
      employeeEmail: e.user.email,
      employeeAvatarUrl: e.user.avatarUrl,
      clientName: e.project?.client?.name ?? "",
      projectName: e.project?.name ?? "",
      taskName: e.task?.name ?? "",
      date: ymd(e.start, offsetMin),
      start: hhmm(e.start, offsetMin),
      end: e.end ? hhmm(e.end, offsetMin) : "",
      hours,
      billable: e.billable,
      billAmountCents: e.billable ? amountForHours(hours, bill) : 0,
      costAmountCents: amountForHours(hours, cost),
      currency: bill.currency,
      tags: e.tags.map((t) => t.name),
      note: e.note,
    };
  });

  return { rows, defaultCurrency };
}
