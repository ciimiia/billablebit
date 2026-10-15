"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export async function createProjectAction(formData: FormData) {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "#6366f1");

  if (!name) throw new Error("Name is required.");

  await prisma.project.create({ data: { name, color, organizationId: admin.organizationId } });
  revalidatePath("/projects");
}

export async function archiveProjectAction(id: string) {
  const admin = await requireAdmin();
  const result = await prisma.project.updateMany({
    where: { id, organizationId: admin.organizationId },
    data: { archived: true },
  });
  if (result.count === 0) throw new Error("Project not found.");
  revalidatePath("/projects");
}

export async function restoreProjectAction(id: string) {
  const admin = await requireAdmin();
  const result = await prisma.project.updateMany({
    where: { id, organizationId: admin.organizationId },
    data: { archived: false },
  });
  if (result.count === 0) throw new Error("Project not found.");
  revalidatePath("/projects");
}
