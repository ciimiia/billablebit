import { parse } from "@/lib/tz";

export type ReportFilters = {
  from?: string;
  to?: string;
  userId?: string;
  projectId?: string;
  clientId?: string;
  tagId?: string;
  billable?: string;
};

/**
 * Builds a Prisma `where` clause for TimeEntry from report filter searchParams, in the
 * viewer's local timezone. Always scoped to the admin's own organization, so one
 * organization's admin can never see or export another organization's data.
 */
export function buildWhere(filters: ReportFilters, offsetMin: number, organizationId: string) {
  const where: Record<string, unknown> = { organizationId };

  if (filters.from || filters.to) {
    const start: Record<string, Date> = {};
    if (filters.from) start.gte = parse(filters.from, "00:00", offsetMin);
    if (filters.to) start.lt = parse(filters.to, "23:59", offsetMin);
    where.start = start;
  }
  if (filters.userId) where.userId = filters.userId;
  if (filters.projectId) where.projectId = filters.projectId;
  if (filters.clientId) where.project = { clientId: filters.clientId };
  if (filters.tagId) where.tags = { some: { id: filters.tagId } };
  if (filters.billable === "true") where.billable = true;
  if (filters.billable === "false") where.billable = false;

  return where;
}
