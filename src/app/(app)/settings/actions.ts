"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { generateApiToken, hashApiToken } from "@/lib/apiToken";

export type ReminderSettingsFormState = { error?: string };

export async function updateReminderSettingsAction(
  _prev: ReminderSettingsFormState,
  formData: FormData
): Promise<ReminderSettingsFormState> {
  const user = await requireUser();

  const reminderEnabled = formData.get("reminderEnabled") === "true";
  const reminderStartTime = String(formData.get("reminderStartTime") ?? "").trim() || null;
  const reminderEndTime = String(formData.get("reminderEndTime") ?? "").trim() || null;

  if (reminderEnabled && (!reminderStartTime || !reminderEndTime)) {
    return { error: "Set both a start and end time to enable reminders." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { reminderEnabled, reminderStartTime, reminderEndTime },
  });

  revalidatePath("/settings");
  return {};
}

export async function createApiTokenAction(name: string): Promise<{ token?: string; error?: string }> {
  const user = await requireUser();
  const trimmed = name.trim() || "Chrome extension";

  const token = generateApiToken();
  await prisma.apiToken.create({
    data: {
      userId: user.id,
      organizationId: user.organizationId,
      name: trimmed,
      tokenHash: hashApiToken(token),
    },
  });

  revalidatePath("/settings");
  return { token };
}

export async function revokeApiTokenAction(tokenId: string): Promise<{ error?: string }> {
  const user = await requireUser();

  const existing = await prisma.apiToken.findUnique({ where: { id: tokenId } });
  if (!existing || existing.userId !== user.id) return { error: "Not found." };

  await prisma.apiToken.delete({ where: { id: tokenId } });
  revalidatePath("/settings");
  return {};
}
