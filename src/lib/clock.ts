import "server-only";
import { prisma } from "@/lib/db";
import { getOffsetMinutes } from "@/lib/tz";
import { resolveProjectAndTask } from "@/lib/entryValidation";
import { isWeekLocked } from "@/lib/timesheets";
import { checkBudgetAlerts } from "@/lib/budgetAlerts";

export type ClockResult = { error?: string };

export async function startClockForUser(
  user: { id: string; organizationId: string },
  opts: { projectId: string | null; taskId: string | null; note: string; billable: boolean; tagIds: string[] }
): Promise<ClockResult> {
  const running = await prisma.timeEntry.findFirst({ where: { userId: user.id, end: null } });
  if (running) return { error: "A timer is already running." };

  const offsetMin = await getOffsetMinutes();
  if (await isWeekLocked(user.id, new Date(), offsetMin)) {
    return { error: "This week has been approved and is locked. Ask an admin to reopen it." };
  }

  const resolved = await resolveProjectAndTask(opts.projectId, opts.taskId, user.organizationId);
  if (resolved.error) return { error: resolved.error };

  await prisma.timeEntry.create({
    data: {
      userId: user.id,
      organizationId: user.organizationId,
      projectId: resolved.projectId,
      taskId: resolved.taskId,
      note: opts.note,
      billable: opts.billable,
      start: new Date(),
      tags: { connect: opts.tagIds.map((id) => ({ id })) },
    },
  });

  return {};
}

export async function stopClockForUser(userId: string, entryId: string): Promise<ClockResult> {
  const offsetMin = await getOffsetMinutes();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.userId !== userId) return { error: "Not found." };
  if (entry.end) return { error: "Already stopped." };
  if (await isWeekLocked(entry.userId, entry.start, offsetMin)) {
    return { error: "This week has been approved and is locked. Ask an admin to reopen it." };
  }

  await prisma.timeEntry.update({ where: { id: entryId }, data: { end: new Date() } });
  if (entry.projectId) await checkBudgetAlerts(entry.projectId);

  return {};
}
