"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, parse } from "@/lib/tz";
import { hasOverlap, resolveProjectAndTask } from "@/lib/entryValidation";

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

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.userId !== user.id) throw new Error("Not found");
  if (entry.end) throw new Error("Already stopped");

  await prisma.timeEntry.update({ where: { id: entryId }, data: { end: new Date() } });

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
}

export async function deleteEntryAction(entryId: string) {
  const user = await requireUser();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry) throw new Error("Not found");

  const isOwnEntry = entry.userId === user.id;
  const isOrganizationAdmin = user.role === "ADMIN" && entry.organizationId === user.organizationId;
  if (!isOwnEntry && !isOrganizationAdmin) throw new Error("Not allowed");

  await prisma.timeEntry.delete({ where: { id: entryId } });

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

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
  return { success: true };
}
