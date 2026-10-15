import "server-only";
import { prisma } from "@/lib/db";
import { dur } from "@/lib/tz";
import { resolveAmount, amountForHours, type RateRow } from "@/lib/rates";

export type ProjectUsage = {
  hoursUsed: number;
  amountUsedCents: number;
  costUsedCents: number;
  hoursPct: number | null;
  amountPct: number | null;
};

/** Hours (all entries), billable amount (billable entries) and cost (all entries) tracked for each project. */
export async function computeProjectUsageMap(
  organizationId: string,
  projectIds: string[]
): Promise<Map<string, ProjectUsage>> {
  const result = new Map<string, ProjectUsage>();
  if (projectIds.length === 0) return result;

  const [projects, entries, organization, billRates, costRates] = await Promise.all([
    prisma.project.findMany({
      where: { id: { in: projectIds }, organizationId },
      select: { id: true, budgetHours: true, budgetAmountCents: true },
    }),
    prisma.timeEntry.findMany({
      where: { organizationId, projectId: { in: projectIds } },
      select: { projectId: true, userId: true, start: true, end: true, billable: true },
    }),
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.billRate.findMany({ where: { organizationId } }),
    prisma.costRate.findMany({ where: { organizationId } }),
  ]);

  const defaultCurrency = organization?.defaultCurrency ?? "USD";
  const billRateRows: RateRow[] = billRates;
  const costRateRows: RateRow[] = costRates;
  const now = new Date();

  const usageByProject = new Map<string, { hours: number; amountCents: number; costCents: number }>();
  for (const e of entries) {
    if (!e.projectId) continue;
    const hours = dur(e.start, e.end ?? now);
    const bucket = usageByProject.get(e.projectId) ?? { hours: 0, amountCents: 0, costCents: 0 };
    bucket.hours += hours;
    if (e.billable) {
      const rate = resolveAmount(billRateRows, e.userId, e.projectId, e.start, defaultCurrency);
      bucket.amountCents += amountForHours(hours, rate);
    }
    const cost = resolveAmount(costRateRows, e.userId, e.projectId, e.start, defaultCurrency);
    bucket.costCents += amountForHours(hours, cost);
    usageByProject.set(e.projectId, bucket);
  }

  for (const p of projects) {
    const usage = usageByProject.get(p.id) ?? { hours: 0, amountCents: 0, costCents: 0 };
    const hoursPct = p.budgetHours ? (usage.hours / p.budgetHours) * 100 : null;
    const amountPct = p.budgetAmountCents ? (usage.amountCents / p.budgetAmountCents) * 100 : null;
    result.set(p.id, {
      hoursUsed: usage.hours,
      amountUsedCents: usage.amountCents,
      costUsedCents: usage.costCents,
      hoursPct,
      amountPct,
    });
  }
  return result;
}
