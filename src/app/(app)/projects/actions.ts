"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export async function createProjectAction(formData: FormData) {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "#6366f1");
  const clientId = String(formData.get("clientId") ?? "") || null;

  if (!name) throw new Error("Name is required.");

  if (clientId) {
    const client = await prisma.client.findFirst({ where: { id: clientId, organizationId: admin.organizationId } });
    if (!client) throw new Error("Client not found.");
  }

  await prisma.project.create({ data: { name, color, clientId, organizationId: admin.organizationId } });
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

export async function setProjectClientAction(formData: FormData) {
  const admin = await requireAdmin();

  const projectId = String(formData.get("projectId") ?? "");
  const clientId = String(formData.get("clientId") ?? "") || null;

  const project = await prisma.project.findFirst({ where: { id: projectId, organizationId: admin.organizationId } });
  if (!project) throw new Error("Project not found.");

  if (clientId) {
    const client = await prisma.client.findFirst({ where: { id: clientId, organizationId: admin.organizationId } });
    if (!client) throw new Error("Client not found.");
  }

  await prisma.project.update({ where: { id: projectId }, data: { clientId } });
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}
