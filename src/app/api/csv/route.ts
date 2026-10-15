import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getOffsetMinutes, ymd, hhmm, dur } from "@/lib/tz";
import { buildWhere } from "@/lib/reportQuery";
import { resolveAmount, amountForHours, type RateRow } from "@/lib/rates";

export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const offsetMin = await getOffsetMinutes();
  const params = req.nextUrl.searchParams;
  const where = buildWhere(
    {
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      userId: params.get("userId") ?? undefined,
      projectId: params.get("projectId") ?? undefined,
      clientId: params.get("clientId") ?? undefined,
      tagId: params.get("tagId") ?? undefined,
      billable: params.get("billable") ?? undefined,
    },
    offsetMin,
    user.organizationId
  );

  const [entries, organization, billRates, costRates] = await Promise.all([
    prisma.timeEntry.findMany({
      where,
      include: { user: true, project: { include: { client: true } }, task: true, tags: true },
      orderBy: { start: "asc" },
    }),
    prisma.organization.findUnique({ where: { id: user.organizationId } }),
    prisma.billRate.findMany({ where: { organizationId: user.organizationId } }),
    prisma.costRate.findMany({ where: { organizationId: user.organizationId } }),
  ]);

  const defaultCurrency = organization?.defaultCurrency ?? "USD";
  const billRateRows: RateRow[] = billRates;
  const costRateRows: RateRow[] = costRates;

  const now = new Date();
  const header = [
    "Employee",
    "Email",
    "Client",
    "Project",
    "Task",
    "Date",
    "Start",
    "End",
    "Hours",
    "Billable",
    "Bill Amount",
    "Cost Amount",
    "Currency",
    "Tags",
    "Note",
  ];
  const rows = entries.map((e) => {
    const hours = dur(e.start, e.end ?? now);
    const bill = resolveAmount(billRateRows, e.userId, e.projectId, e.start, defaultCurrency);
    const cost = resolveAmount(costRateRows, e.userId, e.projectId, e.start, defaultCurrency);
    const billAmount = e.billable ? amountForHours(hours, bill) : 0;
    const costAmount = amountForHours(hours, cost);

    return [
      e.user.name,
      e.user.email,
      e.project?.client?.name ?? "",
      e.project?.name ?? "",
      e.task?.name ?? "",
      ymd(e.start, offsetMin),
      hhmm(e.start, offsetMin),
      e.end ? hhmm(e.end, offsetMin) : "",
      hours.toFixed(2),
      e.billable ? "Yes" : "No",
      (billAmount / 100).toFixed(2),
      (costAmount / 100).toFixed(2),
      bill.currency,
      e.tags.map((t) => t.name).join("; "),
      e.note,
    ].map(csvCell);
  });

  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="timesheet-report.csv"`,
    },
  });
}
