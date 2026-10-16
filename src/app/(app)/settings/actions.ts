"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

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
