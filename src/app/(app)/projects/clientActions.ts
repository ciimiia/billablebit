"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export type ClientFormState = { error?: string };

export async function createClientAction(_prev: ClientFormState, formData: FormData): Promise<ClientFormState> {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  await prisma.client.create({ data: { name, organizationId: admin.organizationId } });
  revalidatePath("/projects");
  return {};
}

export async function archiveClientAction(id: string) {
  const admin = await requireAdmin();
  const result = await prisma.client.updateMany({
    where: { id, organizationId: admin.organizationId },
    data: { archived: true },
  });
  if (result.count === 0) throw new Error("Client not found.");
  revalidatePath("/projects");
}

export async function restoreClientAction(id: string) {
  const admin = await requireAdmin();
  const result = await prisma.client.updateMany({
    where: { id, organizationId: admin.organizationId },
    data: { archived: false },
  });
  if (result.count === 0) throw new Error("Client not found.");
  revalidatePath("/projects");
}
