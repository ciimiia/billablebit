import { NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { getCurrentUser } from "@/lib/session";
import { getOffsetMinutes } from "@/lib/tz";
import { computeReportRows } from "@/lib/reportRows";

export const dynamic = "force-dynamic";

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

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Time Report");

  sheet.columns = [
    { header: "Employee", key: "employeeName", width: 20 },
    { header: "Email", key: "employeeEmail", width: 26 },
    { header: "Client", key: "clientName", width: 18 },
    { header: "Project", key: "projectName", width: 20 },
    { header: "Task", key: "taskName", width: 18 },
    { header: "Date", key: "date", width: 12 },
    { header: "Start", key: "start", width: 8 },
    { header: "End", key: "end", width: 8 },
    { header: "Hours", key: "hours", width: 10 },
    { header: "Billable", key: "billable", width: 10 },
    { header: "Bill Amount", key: "billAmount", width: 12 },
    { header: "Cost Amount", key: "costAmount", width: 12 },
    { header: "Currency", key: "currency", width: 10 },
    { header: "Tags", key: "tags", width: 20 },
    { header: "Note", key: "note", width: 30 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const r of rows) {
    sheet.addRow({
      employeeName: r.employeeName,
      employeeEmail: r.employeeEmail,
      clientName: r.clientName,
      projectName: r.projectName,
      taskName: r.taskName,
      date: r.date,
      start: r.start,
      end: r.end,
      hours: Number(r.hours.toFixed(2)),
      billable: r.billable ? "Yes" : "No",
      billAmount: Number((r.billAmountCents / 100).toFixed(2)),
      costAmount: Number((r.costAmountCents / 100).toFixed(2)),
      currency: r.currency,
      tags: r.tags.join(", "),
      note: r.note,
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="timesheet-report.xlsx"`,
    },
  });
}
