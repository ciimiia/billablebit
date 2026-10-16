import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { parse } from "@/lib/tz";
import type { ReportFilters } from "@/lib/reportQuery";

export type ProjectHours = { projectId: string | null; projectName: string; hours: number };
export type EmployeeHours = { userId: string; userName: string; hours: number };
export type BillableSplit = { billableHours: number; nonBillableHours: number };

/** clientId/tagId filters go through relations that are awkward to express in raw SQL, so they're resolved to id lists via an indexed Prisma lookup first. */
async function resolveScopeIds(
  filters: ReportFilters,
  organizationId: string
): Promise<{ projectIds?: string[]; entryIds?: string[] }> {
  const scope: { projectIds?: string[]; entryIds?: string[] } = {};

  if (filters.clientId) {
    const projects = await prisma.project.findMany({
      where: { organizationId, clientId: filters.clientId },
      select: { id: true },
    });
    scope.projectIds = projects.map((p) => p.id);
  }

  if (filters.tagId) {
    const entries = await prisma.timeEntry.findMany({
      where: { organizationId, tags: { some: { id: filters.tagId } } },
      select: { id: true },
    });
    scope.entryIds = entries.map((e) => e.id);
  }

  return scope;
}

function buildConditions(
  filters: ReportFilters,
  offsetMin: number,
  organizationId: string,
  scope: { projectIds?: string[]; entryIds?: string[] }
): Prisma.Sql {
  const conditions: Prisma.Sql[] = [Prisma.sql`te."organizationId" = ${organizationId}`];

  if (filters.from) conditions.push(Prisma.sql`te."start" >= ${parse(filters.from, "00:00", offsetMin)}`);
  if (filters.to) conditions.push(Prisma.sql`te."start" < ${parse(filters.to, "23:59", offsetMin)}`);
  if (filters.userId) conditions.push(Prisma.sql`te."userId" = ${filters.userId}`);
  if (filters.projectId) conditions.push(Prisma.sql`te."projectId" = ${filters.projectId}`);
  if (filters.billable === "true") conditions.push(Prisma.sql`te."billable" = true`);
  if (filters.billable === "false") conditions.push(Prisma.sql`te."billable" = false`);
  if (scope.projectIds) {
    conditions.push(
      scope.projectIds.length > 0
        ? Prisma.sql`te."projectId" IN (${Prisma.join(scope.projectIds)})`
        : Prisma.sql`false`
    );
  }
  if (scope.entryIds) {
    conditions.push(
      scope.entryIds.length > 0 ? Prisma.sql`te."id" IN (${Prisma.join(scope.entryIds)})` : Prisma.sql`false`
    );
  }

  return Prisma.join(conditions, " AND ");
}

const HOURS_EXPR = Prisma.sql`EXTRACT(EPOCH FROM (COALESCE(te."end", NOW()) - te."start")) / 3600.0`;

export type ReportChartData = {
  byProject: ProjectHours[];
  byEmployee: EmployeeHours[];
  billableSplit: BillableSplit;
};

/**
 * Chart data computed with GROUP BY/SUM pushed to Postgres (using the organizationId+start,
 * organizationId+projectId and organizationId+billable indexes) instead of pulling every
 * matching entry into Node and reducing in JS.
 */
export async function computeReportChartData(
  filters: ReportFilters,
  offsetMin: number,
  organizationId: string
): Promise<ReportChartData> {
  const scope = await resolveScopeIds(filters, organizationId);
  const where = buildConditions(filters, offsetMin, organizationId, scope);

  const [byProjectRaw, byEmployeeRaw, billableRaw] = await Promise.all([
    prisma.$queryRaw<{ projectId: string | null; projectName: string | null; hours: string }[]>(Prisma.sql`
      SELECT te."projectId" AS "projectId", p."name" AS "projectName", SUM(${HOURS_EXPR}) AS hours
      FROM "TimeEntry" te
      LEFT JOIN "Project" p ON p."id" = te."projectId"
      WHERE ${where}
      GROUP BY te."projectId", p."name"
      ORDER BY hours DESC
    `),
    prisma.$queryRaw<{ userId: string; userName: string; hours: string }[]>(Prisma.sql`
      SELECT te."userId" AS "userId", u."name" AS "userName", SUM(${HOURS_EXPR}) AS hours
      FROM "TimeEntry" te
      JOIN "User" u ON u."id" = te."userId"
      WHERE ${where}
      GROUP BY te."userId", u."name"
      ORDER BY hours DESC
    `),
    prisma.$queryRaw<{ billable: boolean; hours: string }[]>(Prisma.sql`
      SELECT te."billable" AS billable, SUM(${HOURS_EXPR}) AS hours
      FROM "TimeEntry" te
      WHERE ${where}
      GROUP BY te."billable"
    `),
  ]);

  const byProject: ProjectHours[] = byProjectRaw.map((r) => ({
    projectId: r.projectId,
    projectName: r.projectName ?? "No project",
    hours: Number(r.hours),
  }));
  const byEmployee: EmployeeHours[] = byEmployeeRaw.map((r) => ({
    userId: r.userId,
    userName: r.userName,
    hours: Number(r.hours),
  }));

  const billableSplit: BillableSplit = { billableHours: 0, nonBillableHours: 0 };
  for (const r of billableRaw) {
    if (r.billable) billableSplit.billableHours = Number(r.hours);
    else billableSplit.nonBillableHours = Number(r.hours);
  }

  return { byProject, byEmployee, billableSplit };
}
