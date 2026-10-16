import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getOffsetMinutes } from "@/lib/tz";
import { computeReportRows } from "@/lib/reportRows";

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
  const { rows } = await computeReportRows(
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
  const csvRows = rows.map((r) =>
    [
      r.employeeName,
      r.employeeEmail,
      r.clientName,
      r.projectName,
      r.taskName,
      r.date,
      r.start,
      r.end,
      r.hours.toFixed(2),
      r.billable ? "Yes" : "No",
      (r.billAmountCents / 100).toFixed(2),
      (r.costAmountCents / 100).toFixed(2),
      r.currency,
      r.tags.join("; "),
      r.note,
    ].map(csvCell)
  );

  const csv = [header, ...csvRows].map((r) => r.join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="timesheet-report.csv"`,
    },
  });
}
