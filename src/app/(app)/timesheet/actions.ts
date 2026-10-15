"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, parse, startOfWeek } from "@/lib/tz";
import { hasOverlap, resolveProjectAndTask } from "@/lib/entryValidation";
import { isWeekLocked } from "@/lib/timesheets";
import { checkBudgetAlerts } from "@/lib/budgetAlerts";

export type ManualEntryState = { error?: string };

export async function createManualEntryAction(
  _prev: ManualEntryState,
  formData: FormData
): Promise<ManualEntryState> {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const date = String(formData.get("date") ?? "");
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!date || !from || !to) {
    return { error: "Date, from and to are required." };
  }

  const projectIdRaw = String(formData.get("projectId") ?? "") || null;
  const taskIdRaw = String(formData.get("taskId") ?? "") || null;
  const resolved = await resolveProjectAndTask(projectIdRaw, taskIdRaw, user.organizationId);
  if (resolved.error) return { error: resolved.error };

  const start = parse(date, from, offsetMin);
  const end = parse(date, to, offsetMin);

  if (end <= start) {
    return { error: "End time must be after start time." };
  }

  if (await hasOverlap(user.id, start, end)) {
    return { error: "This overlaps with another time entry." };
  }

  if (await isWeekLocked(user.id, start, offsetMin)) {
    return { error: "That date falls in a week that has been approved and is locked." };
  }

  const billable = formData.get("billable") === "true";
  const tagIds = formData.getAll("tagIds").map(String);
  const tags = tagIds.length
    ? await prisma.tag.findMany({ where: { id: { in: tagIds }, organizationId: user.organizationId }, select: { id: true } })
    : [];

  await prisma.timeEntry.create({
    data: {
      userId: user.id,
      organizationId: user.organizationId,
      projectId: resolved.projectId,
      taskId: resolved.taskId,
      note,
      billable,
      start,
      end,
      tags: { connect: tags.map((t) => ({ id: t.id })) },
    },
  });

  if (resolved.projectId) await checkBudgetAlerts(resolved.projectId);

  revalidatePath("/timesheet");
  revalidatePath("/dashboard");
  return {};
}

/** Employee submits a week for review. Resubmitting after a rejection clears the old reviewer/comment. */
export async function submitTimesheetAction(weekStartYmd: string) {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();
  const weekStart = startOfWeek(parse(weekStartYmd, "00:00", offsetMin), offsetMin);

  const existing = await prisma.timesheet.findUnique({
    where: { userId_weekStart: { userId: user.id, weekStart } },
  });
  if (existing?.status === "APPROVED") {
    throw new Error("This week is already approved.");
  }

  await prisma.timesheet.upsert({
    where: { userId_weekStart: { userId: user.id, weekStart } },
    create: {
      organizationId: user.organizationId,
      userId: user.id,
      weekStart,
      status: "SUBMITTED",
      submittedAt: new Date(),
    },
    update: {
      status: "SUBMITTED",
      submittedAt: new Date(),
      comment: "",
      reviewerId: null,
      reviewedAt: null,
    },
  });

  revalidatePath("/timesheet");
  revalidatePath("/approvals");
}
