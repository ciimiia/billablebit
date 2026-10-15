import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getOffsetMinutes, ymd, hhmm, dur } from "@/lib/tz";
import { buildWhere } from "@/lib/reportQuery";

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
    },
    offsetMin,
    user.organizationId
  );

  const entries = await prisma.timeEntry.findMany({
    where,
    include: { user: true, project: { include: { client: true } }, task: true, tags: true },
    orderBy: { start: "asc" },
  });

  const now = new Date();
  const header = ["Employee", "Email", "Client", "Project", "Task", "Date", "Start", "End", "Hours", "Tags", "Note"];
  const rows = entries.map((e) =>
    [
      e.user.name,
      e.user.email,
      e.project?.client?.name ?? "",
      e.project?.name ?? "",
      e.task?.name ?? "",
      ymd(e.start, offsetMin),
      hhmm(e.start, offsetMin),
      e.end ? hhmm(e.end, offsetMin) : "",
      dur(e.start, e.end ?? now).toFixed(2),
      e.tags.map((t) => t.name).join("; "),
      e.note,
    ].map(csvCell)
  );

  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="timesheet-report.csv"`,
    },
  });
}
