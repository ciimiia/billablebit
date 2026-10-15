import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getOffsetMinutes, ymd } from "@/lib/tz";
import { computeMonthlyReport } from "@/lib/monthlyReport";

export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function fmt(n: number): string {
  return n.toFixed(2);
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const offsetMin = await getOffsetMinutes();
  const params = req.nextUrl.searchParams;
  const ym = params.get("m") ?? ymd(new Date(), offsetMin).slice(0, 7);
  const [year, month] = ym.split("-").map(Number);
  const approvedOnly = params.get("approvedOnly") === "true";

  const report = await computeMonthlyReport({
    organizationId: user.organizationId,
    year,
    month,
    offsetMin,
    approvedOnly,
  });

  const header = ["Employee", "Target", "Tracked", "Difference", "Percent", "Status"];
  const rows = report.rows.map((r) =>
    [r.name, fmt(r.target), fmt(r.tracked), fmt(r.difference), r.percent === null ? "" : fmt(r.percent), r.status].map(csvCell)
  );
  rows.push(
    [
      "Total",
      fmt(report.totals.target),
      fmt(report.totals.tracked),
      fmt(report.totals.difference),
      report.totals.percent === null ? "" : fmt(report.totals.percent),
      "",
    ].map(csvCell)
  );

  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="monthly-targets-${ym}.csv"`,
    },
  });
}
