"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

const FILTER_KEYS = ["from", "to", "userId", "projectId", "clientId", "tagId", "billable", "view"] as const;

export async function saveReportFilterAction(formData: FormData) {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Name is required.");

  const params: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = String(formData.get(key) ?? "").trim();
    if (value) params[key] = value;
  }

  await prisma.savedReportFilter.create({
    data: { organizationId: admin.organizationId, userId: admin.id, name, params },
  });

  revalidatePath("/reports");
}

export async function deleteSavedReportFilterAction(id: string) {
  const admin = await requireAdmin();
  await prisma.savedReportFilter.deleteMany({ where: { id, organizationId: admin.organizationId } });
  revalidatePath("/reports");
}
