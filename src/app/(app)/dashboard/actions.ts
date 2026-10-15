"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, parse } from "@/lib/tz";
import { hasOverlap, resolveProjectAndTask } from "@/lib/entryValidation";
import { isWeekLocked } from "@/lib/timesheets";
import { logAudit, serializeEntry } from "@/lib/audit";
import { checkBudgetAlerts } from "@/lib/budgetAlerts";

export type EntryFormState = { error?: string; success?: boolean };

async function validTagIds(tagIds: string[], organizationId: string): Promise<string[]> {
  if (tagIds.length === 0) return [];
  const tags = await prisma.tag.findMany({ where: { id: { in: tagIds }, organizationId }, select: { id: true } });
  return tags.map((t) => t.id);
}

export async function clockInAction(formData: FormData) {
  const user = await requireUser();

  const running = await prisma.timeEntry.findFirst({ where: { userId: user.id, end: null } });
  if (running) {
    throw new Error("A timer is already running.");
  }

  const offsetMin = await getOffsetMinutes();
  if (await isWeekLocked(user.id, new Date(), offsetMin)) {
    throw new Error("This week has been approved and is locked. Ask an admin to reopen it.");
  }

  const projectIdRaw = String(formData.get("projectId") ?? "") || null;
  const taskIdRaw = String(formData.get("taskId") ?? "") || null;
  const resolved = await resolveProjectAndTask(projectIdRaw, taskIdRaw, user.organizationId);
  if (resolved.error) throw new Error(resolved.error);

  const note = String(formData.get("note") ?? "").trim();
  const billable = formData.get("billable") === "true";
  const tagIds = await validTagIds(formData.getAll("tagIds").map(String), user.organizationId);

  await prisma.timeEntry.create({
    data: {
      userId: user.id,
      organizationId: user.organizationId,
      projectId: resolved.projectId,
      taskId: resolved.taskId,
      note,
      billable,
      start: new Date(),
      tags: { connect: tagIds.map((id) => ({ id })) },
    },
  });

  revalidatePath("/dashboard");
}

export async function clockOutAction(entryId: string) {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.userId !== user.id) throw new Error("Not found");
  if (entry.end) throw new Error("Already stopped");
  if (await isWeekLocked(entry.userId, entry.start, offsetMin)) {
    throw new Error("This week has been approved and is locked. Ask an admin to reopen it.");
  }

  await prisma.timeEntry.update({ where: { id: entryId }, data: { end: new Date() } });
  if (entry.projectId) await checkBudgetAlerts(entry.projectId);

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
}

export async function deleteEntryAction(entryId: string) {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry) throw new Error("Not found");

  const isOwnEntry = entry.userId === user.id;
  const isOrganizationAdmin = user.role === "ADMIN" && entry.organizationId === user.organizationId;
  if (!isOwnEntry && !isOrganizationAdmin) throw new Error("Not allowed");

  if (await isWeekLocked(entry.userId, entry.start, offsetMin)) {
    throw new Error("This week has been approved and is locked. Ask an admin to reopen it.");
  }

  await prisma.timeEntry.delete({ where: { id: entryId } });

  await logAudit({
    organizationId: entry.organizationId,
    userId: user.id,
    userName: user.name,
    action: "DELETE",
    entity: "TimeEntry",
    entityId: entry.id,
    before: serializeEntry(entry),
    after: null,
  });

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
}

export async function updateEntryAction(_prev: EntryFormState, formData: FormData): Promise<EntryFormState> {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const entryId = String(formData.get("entryId") ?? "");
  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry) return { error: "Entry not found." };

  const isOwnEntry = entry.userId === user.id;
  const isOrganizationAdmin = user.role === "ADMIN" && entry.organizationId === user.organizationId;
  if (!isOwnEntry && !isOrganizationAdmin) return { error: "Not allowed." };

  if (await isWeekLocked(entry.userId, entry.start, offsetMin)) {
    return { error: "This week has been approved and is locked. Ask an admin to reopen it." };
  }

  const date = String(formData.get("date") ?? "");
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!date || !from) {
    return { error: "Date and start time are required." };
  }

  const start = parse(date, from, offsetMin);
  const end = to ? parse(date, to, offsetMin) : null;

  if (end && end <= start) {
    return { error: "End time must be after start time." };
  }

  const projectIdRaw = String(formData.get("projectId") ?? "") || null;
  const taskIdRaw = String(formData.get("taskId") ?? "") || null;
  const resolved = await resolveProjectAndTask(projectIdRaw, taskIdRaw, entry.organizationId);
  if (resolved.error) return { error: resolved.error };

  if (await hasOverlap(entry.userId, start, end, entry.id)) {
    return { error: "This overlaps with another time entry." };
  }

  if (await isWeekLocked(entry.userId, start, offsetMin)) {
    return { error: "That date falls in a week that has been approved and is locked." };
  }

  const billable = formData.get("billable") === "true";
  const tagIds = await validTagIds(formData.getAll("tagIds").map(String), entry.organizationId);

  await prisma.timeEntry.update({
    where: { id: entryId },
    data: {
      start,
      end,
      projectId: resolved.projectId,
      taskId: resolved.taskId,
      note,
      billable,
      tags: { set: tagIds.map((id) => ({ id })) },
    },
  });

  await logAudit({
    organizationId: entry.organizationId,
    userId: user.id,
    userName: user.name,
    action: "UPDATE",
    entity: "TimeEntry",
    entityId: entry.id,
    before: serializeEntry(entry),
    after: serializeEntry({ ...entry, start, end, projectId: resolved.projectId, taskId: resolved.taskId, note, billable }),
  });

  if (resolved.projectId) await checkBudgetAlerts(resolved.projectId);
  if (entry.projectId && entry.projectId !== resolved.projectId) await checkBudgetAlerts(entry.projectId);

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
  return { success: true };
}
