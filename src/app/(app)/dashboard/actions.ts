"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export async function clockInAction(formData: FormData) {
  const user = await requireUser();

  const running = await prisma.timeEntry.findFirst({ where: { userId: user.id, end: null } });
  if (running) {
    throw new Error("A timer is already running.");
  }

  const projectId = String(formData.get("projectId") ?? "") || null;
  if (projectId) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId: user.organizationId } });
    if (!project) throw new Error("Project not found.");
  }
  const note = String(formData.get("note") ?? "").trim();

  await prisma.timeEntry.create({
    data: { userId: user.id, organizationId: user.organizationId, projectId, note, start: new Date() },
  });

  revalidatePath("/dashboard");
}

export async function clockOutAction(entryId: string) {
  const user = await requireUser();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.userId !== user.id) throw new Error("Not found");
  if (entry.end) throw new Error("Already stopped");

  await prisma.timeEntry.update({ where: { id: entryId }, data: { end: new Date() } });

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
}

export async function deleteEntryAction(entryId: string) {
  const user = await requireUser();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry) throw new Error("Not found");

  const isOwnEntry = entry.userId === user.id;
  const isOrganizationAdmin = user.role === "ADMIN" && entry.organizationId === user.organizationId;
  if (!isOwnEntry && !isOrganizationAdmin) throw new Error("Not allowed");

  await prisma.timeEntry.delete({ where: { id: entryId } });

  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
}
