import { parse } from "@/lib/tz";

export type ReportFilters = {
  from?: string;
  to?: string;
  userId?: string;
  projectId?: string;
};

/**
 * Builds a Prisma `where` clause for TimeEntry from report filter searchParams, in the
 * viewer's local timezone. Always scoped to the admin's own company via the entry's user,
 * so one company's admin can never see or export another company's data.
 */
export function buildWhere(filters: ReportFilters, offsetMin: number, companyId: string) {
  const where: Record<string, unknown> = { user: { companyId } };

  if (filters.from || filters.to) {
    const start: Record<string, Date> = {};
    if (filters.from) start.gte = parse(filters.from, "00:00", offsetMin);
    if (filters.to) start.lt = parse(filters.to, "23:59", offsetMin);
    where.start = start;
  }
  if (filters.userId) where.userId = filters.userId;
  if (filters.projectId) where.projectId = filters.projectId;

  return where;
}
