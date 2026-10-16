"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { logAudit, serializeEntry } from "@/lib/audit";
import { checkBudgetAlerts } from "@/lib/budgetAlerts";

export type IdleResolution = "keep" | "discard" | "discardAndStop";

/**
 * Resolves an idle period on the user's currently running timer. "keep" is a no-op; "discard"
 * and "discardAndStop" stop the running entry at the moment activity ceased (so the idle gap is
 * never counted) and, for "discard", start a fresh entry now with the same project/task/note/
 * billable/tags so the user's work continues uninterrupted.
 */
export async function resolveIdleAction(
  entryId: string,
  idleStartAtIso: string,
  resolution: IdleResolution
): Promise<{ newEntryId?: string }> {
  const user = await requireUser();

  if (resolution === "keep") {
    return {};
  }

  const entry = await prisma.timeEntry.findFirst({
    where: { id: entryId, userId: user.id, end: null },
    include: { tags: { select: { id: true } } },
  });
  if (!entry) throw new Error("Timer not found or already stopped.");

  const idleStartAt = new Date(idleStartAtIso);
  if (Number.isNaN(idleStartAt.getTime()) || idleStartAt <= entry.start) {
    throw new Error("Invalid idle start time.");
  }

  await prisma.timeEntry.update({ where: { id: entry.id }, data: { end: idleStartAt } });

  await logAudit({
    organizationId: entry.organizationId,
    userId: user.id,
    userName: user.name,
    action: resolution === "discard" ? "IDLE_DISCARD" : "IDLE_DISCARD_STOP",
    entity: "TimeEntry",
    entityId: entry.id,
    before: serializeEntry(entry),
    after: serializeEntry({ ...entry, end: idleStartAt }),
  });

  if (entry.projectId) await checkBudgetAlerts(entry.projectId);

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");

  if (resolution === "discardAndStop") {
    return {};
  }

  const newEntry = await prisma.timeEntry.create({
    data: {
      userId: user.id,
      organizationId: entry.organizationId,
      projectId: entry.projectId,
      taskId: entry.taskId,
      note: entry.note,
      billable: entry.billable,
      start: new Date(),
      tags: { connect: entry.tags.map((t) => ({ id: t.id })) },
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");

  return { newEntryId: newEntry.id };
}
