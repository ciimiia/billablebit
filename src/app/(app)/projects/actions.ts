"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { checkBudgetAlerts } from "@/lib/budgetAlerts";

function parseBudgetHours(formData: FormData): number | null {
  const raw = String(formData.get("budgetHours") ?? "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function parseBudgetAmountCents(formData: FormData): number | null {
  const raw = String(formData.get("budgetAmount") ?? "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

export async function createProjectAction(formData: FormData) {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "#6366f1");
  const clientId = String(formData.get("clientId") ?? "") || null;
  const defaultBillable = formData.get("defaultBillable") === "true";
  const budgetHours = parseBudgetHours(formData);
  const budgetAmountCents = parseBudgetAmountCents(formData);

  if (!name) throw new Error("Name is required.");

  if (clientId) {
    const client = await prisma.client.findFirst({ where: { id: clientId, organizationId: admin.organizationId } });
    if (!client) throw new Error("Client not found.");
  }

  await prisma.project.create({
    data: { name, color, clientId, defaultBillable, budgetHours, budgetAmountCents, organizationId: admin.organizationId },
  });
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

export async function updateProjectSettingsAction(formData: FormData) {
  const admin = await requireAdmin();

  const projectId = String(formData.get("projectId") ?? "");
  const clientId = String(formData.get("clientId") ?? "") || null;
  const defaultBillable = formData.get("defaultBillable") === "true";
  const budgetHours = parseBudgetHours(formData);
  const budgetAmountCents = parseBudgetAmountCents(formData);

  const project = await prisma.project.findFirst({ where: { id: projectId, organizationId: admin.organizationId } });
  if (!project) throw new Error("Project not found.");

  if (clientId) {
    const client = await prisma.client.findFirst({ where: { id: clientId, organizationId: admin.organizationId } });
    if (!client) throw new Error("Client not found.");
  }

  await prisma.project.update({
    where: { id: projectId },
    data: { clientId, defaultBillable, budgetHours, budgetAmountCents },
  });

  await checkBudgetAlerts(projectId);

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}

export async function acknowledgeBudgetAlertAction(id: string) {
  const admin = await requireAdmin();
  await prisma.budgetAlert.updateMany({
    where: { id, organizationId: admin.organizationId },
    data: { acknowledged: true },
  });
  revalidatePath("/projects");
  revalidatePath("/dashboard");
}
