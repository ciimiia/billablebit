"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser, requireAdmin } from "@/lib/session";
import { getOffsetMinutes, parse } from "@/lib/tz";

export type TimeOffFormState = { error?: string };

export async function requestTimeOffAction(
  _prev: TimeOffFormState,
  formData: FormData
): Promise<TimeOffFormState> {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const typeId = String(formData.get("typeId") ?? "");
  const startDateStr = String(formData.get("startDate") ?? "");
  const endDateStr = String(formData.get("endDate") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const startHalfDay = formData.get("startHalfDay") === "true";
  const endHalfDay = formData.get("endHalfDay") === "true";

  if (!typeId || !startDateStr || !endDateStr) {
    return { error: "Type, start date and end date are required." };
  }

  const type = await prisma.timeOffType.findFirst({
    where: { id: typeId, organizationId: user.organizationId, archived: false },
  });
  if (!type) return { error: "Time off type not found." };

  const startDate = parse(startDateStr, "00:00", offsetMin);
  const endDate = parse(endDateStr, "00:00", offsetMin);
  if (endDate < startDate) return { error: "End date must be on or after the start date." };

  await prisma.timeOffRequest.create({
    data: {
      organizationId: user.organizationId,
      userId: user.id,
      typeId,
      startDate,
      endDate,
      startHalfDay,
      endHalfDay,
      note,
    },
  });

  revalidatePath("/time-off");
  revalidatePath("/approvals");
  return {};
}

export type TimeOffTypeFormState = { error?: string };

export async function createTimeOffTypeAction(
  _prev: TimeOffTypeFormState,
  formData: FormData
): Promise<TimeOffTypeFormState> {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  const paid = formData.get("paid") === "true";
  const annualAllowanceDays = Number(formData.get("annualAllowanceDays") ?? 0);
  const color = String(formData.get("color") ?? "#6366f1");

  await prisma.timeOffType.create({
    data: {
      organizationId: admin.organizationId,
      name,
      paid,
      annualAllowanceDays: Number.isFinite(annualAllowanceDays) ? annualAllowanceDays : 0,
      color,
    },
  });

  revalidatePath("/time-off");
  return {};
}

async function setTimeOffTypeArchived(typeId: string, archived: boolean) {
  const admin = await requireAdmin();
  await prisma.timeOffType.updateMany({
    where: { id: typeId, organizationId: admin.organizationId },
    data: { archived },
  });
  revalidatePath("/time-off");
}

export async function archiveTimeOffTypeAction(typeId: string) {
  await setTimeOffTypeArchived(typeId, true);
}

export async function restoreTimeOffTypeAction(typeId: string) {
  await setTimeOffTypeArchived(typeId, false);
}

export type HolidayFormState = { error?: string };

export async function createHolidayAction(
  _prev: HolidayFormState,
  formData: FormData
): Promise<HolidayFormState> {
  const admin = await requireAdmin();
  const offsetMin = await getOffsetMinutes();

  const name = String(formData.get("name") ?? "").trim();
  const dateStr = String(formData.get("date") ?? "");
  if (!name || !dateStr) return { error: "Name and date are required." };

  const date = parse(dateStr, "00:00", offsetMin);

  await prisma.holiday.upsert({
    where: { organizationId_date: { organizationId: admin.organizationId, date } },
    create: { organizationId: admin.organizationId, date, name },
    update: { name },
  });

  revalidatePath("/time-off");
  revalidatePath("/calendar");
  return {};
}

export async function deleteHolidayAction(holidayId: string) {
  const admin = await requireAdmin();
  await prisma.holiday.deleteMany({ where: { id: holidayId, organizationId: admin.organizationId } });
  revalidatePath("/time-off");
  revalidatePath("/calendar");
}
