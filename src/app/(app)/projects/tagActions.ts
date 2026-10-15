"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export type TagFormState = { error?: string };

export async function createTagAction(_prev: TagFormState, formData: FormData): Promise<TagFormState> {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "#6366f1");

  if (!name) return { error: "Name is required." };

  const existing = await prisma.tag.findFirst({ where: { organizationId: admin.organizationId, name } });
  if (existing) return { error: "A tag with that name already exists." };

  await prisma.tag.create({ data: { name, color, organizationId: admin.organizationId } });
  revalidatePath("/projects");
  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
  revalidatePath("/reports");
  return {};
}

export async function deleteTagAction(id: string) {
  const admin = await requireAdmin();

  const result = await prisma.tag.deleteMany({ where: { id, organizationId: admin.organizationId } });
  if (result.count === 0) throw new Error("Tag not found.");

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
  revalidatePath("/reports");
}
