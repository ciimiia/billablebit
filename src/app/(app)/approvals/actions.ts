"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export type ApprovalFormState = { error?: string };

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("Admin access required.");
  return user;
}

export async function approveTimesheetAction(
  _prev: ApprovalFormState,
  formData: FormData
): Promise<ApprovalFormState> {
  const admin = await requireAdmin();
  const timesheetId = String(formData.get("timesheetId") ?? "");
  const comment = String(formData.get("comment") ?? "").trim();

  const timesheet = await prisma.timesheet.findFirst({
    where: { id: timesheetId, organizationId: admin.organizationId },
  });
  if (!timesheet) return { error: "Timesheet not found." };
  if (timesheet.status !== "SUBMITTED") return { error: "Only submitted timesheets can be approved." };

  await prisma.timesheet.update({
    where: { id: timesheetId },
    data: { status: "APPROVED", reviewerId: admin.id, comment, reviewedAt: new Date() },
  });

  await logAudit({
    organizationId: admin.organizationId,
    userId: admin.id,
    userName: admin.name,
    action: "APPROVE",
    entity: "Timesheet",
    entityId: timesheetId,
    before: { status: timesheet.status },
    after: { status: "APPROVED", comment },
  });

  revalidatePath("/approvals");
  revalidatePath("/timesheet");
  return {};
}

export async function rejectTimesheetAction(
  _prev: ApprovalFormState,
  formData: FormData
): Promise<ApprovalFormState> {
  const admin = await requireAdmin();
  const timesheetId = String(formData.get("timesheetId") ?? "");
  const comment = String(formData.get("comment") ?? "").trim();
  if (!comment) return { error: "A comment is required when rejecting a timesheet." };

  const timesheet = await prisma.timesheet.findFirst({
    where: { id: timesheetId, organizationId: admin.organizationId },
  });
  if (!timesheet) return { error: "Timesheet not found." };
  if (timesheet.status !== "SUBMITTED") return { error: "Only submitted timesheets can be rejected." };

  await prisma.timesheet.update({
    where: { id: timesheetId },
    data: { status: "REJECTED", reviewerId: admin.id, comment, reviewedAt: new Date() },
  });

  await logAudit({
    organizationId: admin.organizationId,
    userId: admin.id,
    userName: admin.name,
    action: "REJECT",
    entity: "Timesheet",
    entityId: timesheetId,
    before: { status: timesheet.status },
    after: { status: "REJECTED", comment },
  });

  revalidatePath("/approvals");
  revalidatePath("/timesheet");
  return {};
}

export async function approveTimeOffRequestAction(requestId: string) {
  const admin = await requireAdmin();

  const request = await prisma.timeOffRequest.findFirst({
    where: { id: requestId, organizationId: admin.organizationId },
  });
  if (!request) throw new Error("Request not found.");
  if (request.status !== "PENDING") throw new Error("Only pending requests can be approved.");

  await prisma.timeOffRequest.update({
    where: { id: requestId },
    data: { status: "APPROVED", reviewerId: admin.id, reviewedAt: new Date() },
  });

  await logAudit({
    organizationId: admin.organizationId,
    userId: admin.id,
    userName: admin.name,
    action: "APPROVE",
    entity: "TimeOffRequest",
    entityId: requestId,
    before: { status: request.status },
    after: { status: "APPROVED" },
  });

  revalidatePath("/approvals");
  revalidatePath("/time-off");
  revalidatePath("/calendar");
}

export async function rejectTimeOffRequestAction(requestId: string) {
  const admin = await requireAdmin();

  const request = await prisma.timeOffRequest.findFirst({
    where: { id: requestId, organizationId: admin.organizationId },
  });
  if (!request) throw new Error("Request not found.");
  if (request.status !== "PENDING") throw new Error("Only pending requests can be rejected.");

  await prisma.timeOffRequest.update({
    where: { id: requestId },
    data: { status: "REJECTED", reviewerId: admin.id, reviewedAt: new Date() },
  });

  await logAudit({
    organizationId: admin.organizationId,
    userId: admin.id,
    userName: admin.name,
    action: "REJECT",
    entity: "TimeOffRequest",
    entityId: requestId,
    before: { status: request.status },
    after: { status: "REJECTED" },
  });

  revalidatePath("/approvals");
  revalidatePath("/time-off");
  revalidatePath("/calendar");
}

export async function reopenTimesheetAction(timesheetId: string) {
  const admin = await requireAdmin();

  const timesheet = await prisma.timesheet.findFirst({
    where: { id: timesheetId, organizationId: admin.organizationId },
  });
  if (!timesheet) throw new Error("Timesheet not found.");

  await prisma.timesheet.update({
    where: { id: timesheetId },
    data: { status: "OPEN", reviewerId: null, comment: "", reviewedAt: null, submittedAt: null },
  });

  await logAudit({
    organizationId: admin.organizationId,
    userId: admin.id,
    userName: admin.name,
    action: "REOPEN",
    entity: "Timesheet",
    entityId: timesheetId,
    before: { status: timesheet.status },
    after: { status: "OPEN" },
  });

  revalidatePath("/approvals");
  revalidatePath("/timesheet");
}
