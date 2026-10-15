import "server-only";
import { prisma } from "@/lib/db";
import { computeProjectUsageMap } from "@/lib/projectBudget";
import { sendEmail } from "@/lib/email";
import { formatMoney } from "@/lib/money";
import { formatHours } from "@/lib/tz";

type AlertKind = "HOURS_80" | "HOURS_100" | "AMOUNT_80" | "AMOUNT_100";

/** Creates the alert once (unique on projectId+kind) and emails org admins; a no-op if it already exists. */
async function ensureAlert(organizationId: string, projectId: string, kind: AlertKind, message: string): Promise<void> {
  const existing = await prisma.budgetAlert.findUnique({ where: { projectId_kind: { projectId, kind } } });
  if (existing) return;

  try {
    await prisma.budgetAlert.create({ data: { organizationId, projectId, kind } });
  } catch {
    return; // lost a create race to another request; the other one will have emailed
  }

  const admins = await prisma.user.findMany({ where: { organizationId, role: "ADMIN" }, select: { email: true } });
  await sendEmail({ to: admins.map((a) => a.email), subject: "Project budget alert", text: message });
}

/** Checks a project's budget usage against the 80%/100% thresholds and raises any alerts newly crossed. */
export async function checkBudgetAlerts(projectId: string): Promise<void> {
  const project = await prisma.project.findUnique({ where: { id: projectId }, include: { organization: true } });
  if (!project || !project.organization) return;
  if (!project.budgetHours && !project.budgetAmountCents) return;

  const usage = (await computeProjectUsageMap(project.organizationId, [projectId])).get(projectId);
  if (!usage) return;

  const currency = project.organization.defaultCurrency;

  if (project.budgetHours && usage.hoursPct !== null) {
    if (usage.hoursPct >= 80) {
      await ensureAlert(
        project.organizationId,
        projectId,
        "HOURS_80",
        `Project "${project.name}" has used 80% of its hour budget: ${formatHours(usage.hoursUsed)} of ${formatHours(project.budgetHours)}.`
      );
    }
    if (usage.hoursPct >= 100) {
      await ensureAlert(
        project.organizationId,
        projectId,
        "HOURS_100",
        `Project "${project.name}" has reached its hour budget: ${formatHours(usage.hoursUsed)} of ${formatHours(project.budgetHours)}.`
      );
    }
  }

  if (project.budgetAmountCents && usage.amountPct !== null) {
    if (usage.amountPct >= 80) {
      await ensureAlert(
        project.organizationId,
        projectId,
        "AMOUNT_80",
        `Project "${project.name}" has used 80% of its budget: ${formatMoney(usage.amountUsedCents, currency)} of ${formatMoney(project.budgetAmountCents, currency)}.`
      );
    }
    if (usage.amountPct >= 100) {
      await ensureAlert(
        project.organizationId,
        projectId,
        "AMOUNT_100",
        `Project "${project.name}" has reached its budget: ${formatMoney(usage.amountUsedCents, currency)} of ${formatMoney(project.budgetAmountCents, currency)}.`
      );
    }
  }
}
