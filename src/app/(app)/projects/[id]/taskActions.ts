"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export type TaskFormState = { error?: string };

export async function createTaskAction(_prev: TaskFormState, formData: FormData): Promise<TaskFormState> {
  const admin = await requireAdmin();

  const projectId = String(formData.get("projectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  const project = await prisma.project.findFirst({ where: { id: projectId, organizationId: admin.organizationId } });
  if (!project) return { error: "Project not found." };

  await prisma.task.create({ data: { name, projectId } });
  revalidatePath(`/projects/${projectId}`);
  return {};
}

export async function archiveTaskAction(taskId: string, projectId: string) {
  const admin = await requireAdmin();

  const result = await prisma.task.updateMany({
    where: { id: taskId, project: { organizationId: admin.organizationId } },
    data: { archived: true },
  });
  if (result.count === 0) throw new Error("Task not found.");
  revalidatePath(`/projects/${projectId}`);
}

export async function restoreTaskAction(taskId: string, projectId: string) {
  const admin = await requireAdmin();

  const result = await prisma.task.updateMany({
    where: { id: taskId, project: { organizationId: admin.organizationId } },
    data: { archived: false },
  });
  if (result.count === 0) throw new Error("Task not found.");
  revalidatePath(`/projects/${projectId}`);
}
