"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getOffsetMinutes, parse } from "@/lib/tz";

export type RateFormState = { error?: string };

async function createRate(model: "billRate" | "costRate", formData: FormData): Promise<RateFormState> {
  const admin = await requireAdmin();
  const offsetMin = await getOffsetMinutes();

  const userId = String(formData.get("userId") ?? "");
  const projectId = String(formData.get("projectId") ?? "") || null;
  const amountStr = String(formData.get("amount") ?? "").trim();
  const currency = String(formData.get("currency") ?? "").trim().toUpperCase();
  const validFromStr = String(formData.get("validFrom") ?? "");

  if (!amountStr || !currency || !validFromStr) {
    return { error: "Amount, currency, and valid-from date are required." };
  }

  const amount = Number(amountStr);
  if (!Number.isFinite(amount) || amount < 0) {
    return { error: "Amount must be a positive number." };
  }

  const targetUser = await prisma.user.findFirst({ where: { id: userId, organizationId: admin.organizationId } });
  if (!targetUser) return { error: "User not found." };

  if (projectId) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId: admin.organizationId } });
    if (!project) return { error: "Project not found." };
  }

  const validFrom = parse(validFromStr, "00:00", offsetMin);
  const amountCents = Math.round(amount * 100);

  const data = { organizationId: admin.organizationId, userId, projectId, amountCents, currency, validFrom };

  if (model === "billRate") {
    await prisma.billRate.create({ data });
  } else {
    await prisma.costRate.create({ data });
  }

  revalidatePath(`/team/${userId}`);
  return {};
}

export async function createBillRateAction(_prev: RateFormState, formData: FormData): Promise<RateFormState> {
  return createRate("billRate", formData);
}

export async function createCostRateAction(_prev: RateFormState, formData: FormData): Promise<RateFormState> {
  return createRate("costRate", formData);
}

export async function deleteBillRateAction(id: string, userId: string) {
  const admin = await requireAdmin();
  const result = await prisma.billRate.deleteMany({ where: { id, organizationId: admin.organizationId } });
  if (result.count === 0) throw new Error("Rate not found.");
  revalidatePath(`/team/${userId}`);
}

export async function deleteCostRateAction(id: string, userId: string) {
  const admin = await requireAdmin();
  const result = await prisma.costRate.deleteMany({ where: { id, organizationId: admin.organizationId } });
  if (result.count === 0) throw new Error("Rate not found.");
  revalidatePath(`/team/${userId}`);
}
