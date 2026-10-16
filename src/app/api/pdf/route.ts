import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getOffsetMinutes } from "@/lib/tz";
import { computeReportRows } from "@/lib/reportRows";
import { renderReportPdf } from "@/lib/reportPdf";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const offsetMin = await getOffsetMinutes();
  const params = req.nextUrl.searchParams;
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const userId = params.get("userId") ?? undefined;
  const projectId = params.get("projectId") ?? undefined;

  const [{ rows, defaultCurrency }, filterUser, filterProject] = await Promise.all([
    computeReportRows(
      {
        from,
        to,
        userId,
        projectId,
        clientId: params.get("clientId") ?? undefined,
        tagId: params.get("tagId") ?? undefined,
        billable: params.get("billable") ?? undefined,
      },
      offsetMin,
      user.organizationId
    ),
    userId ? prisma.user.findUnique({ where: { id: userId }, select: { name: true } }) : null,
    projectId ? prisma.project.findUnique({ where: { id: projectId }, select: { name: true } }) : null,
  ]);

  const summaryParts: string[] = [];
  summaryParts.push(from || to ? `${from ?? "…"} to ${to ?? "…"}` : "All time");
  if (filterUser) summaryParts.push(filterUser.name);
  if (filterProject) summaryParts.push(filterProject.name);

  const totals = rows.reduce(
    (acc, r) => {
      acc.hours += r.hours;
      if (r.billable) acc.billableCents += r.billAmountCents;
      acc.costCents += r.costAmountCents;
      return acc;
    },
    { hours: 0, billableCents: 0, costCents: 0 }
  );

  const buffer = await renderReportPdf({
    generatedAt: new Date(),
    filterSummary: summaryParts.join(" - "),
    totals: {
      hours: totals.hours,
      billableCents: totals.billableCents,
      costCents: totals.costCents,
      profitCents: totals.billableCents - totals.costCents,
      currency: defaultCurrency,
    },
    rows,
  });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="timesheet-report.pdf"`,
    },
  });
}
