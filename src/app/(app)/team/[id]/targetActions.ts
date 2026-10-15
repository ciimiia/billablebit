"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getOffsetMinutes, parse } from "@/lib/tz";
import type { EmploymentType } from "@prisma/client";

export type TargetFormState = { error?: string };

const EMPLOYMENT_TYPES: EmploymentType[] = ["FULL_TIME", "PART_TIME", "CUSTOM"];

export async function createEmploymentTargetAction(
  _prev: TargetFormState,
  formData: FormData
): Promise<TargetFormState> {
  const admin = await requireAdmin();
  const offsetMin = await getOffsetMinutes();

  const userId = String(formData.get("userId") ?? "");
  const typeRaw = String(formData.get("type") ?? "");
  const monthlyHoursStr = String(formData.get("monthlyHours") ?? "").trim();
  const validFromStr = String(formData.get("validFrom") ?? "");

  if (!EMPLOYMENT_TYPES.includes(typeRaw as EmploymentType)) {
    return { error: "Invalid employment type." };
  }
  if (!monthlyHoursStr || !validFromStr) {
    return { error: "Monthly hours and a valid-from date are required." };
  }

  const monthlyHours = Number(monthlyHoursStr);
  if (!Number.isFinite(monthlyHours) || monthlyHours < 0) {
    return { error: "Monthly hours must be a positive number." };
  }

  const targetUser = await prisma.user.findFirst({ where: { id: userId, organizationId: admin.organizationId } });
  if (!targetUser) return { error: "User not found." };

  const validFrom = parse(validFromStr, "00:00", offsetMin);

  await prisma.employmentTarget.create({
    data: {
      organizationId: admin.organizationId,
      userId,
      type: typeRaw as EmploymentType,
      monthlyHours,
      validFrom,
    },
  });

  revalidatePath(`/team/${userId}`);
  return {};
}

export async function deleteEmploymentTargetAction(id: string, userId: string) {
  const admin = await requireAdmin();
  const result = await prisma.employmentTarget.deleteMany({ where: { id, organizationId: admin.organizationId } });
  if (result.count === 0) throw new Error("Target not found.");
  revalidatePath(`/team/${userId}`);
}
