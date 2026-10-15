"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, parse } from "@/lib/tz";

export type ManualEntryState = { error?: string };

export async function createManualEntryAction(
  _prev: ManualEntryState,
  formData: FormData
): Promise<ManualEntryState> {
  const user = await requireUser();
  const offsetMin = await getOffsetMinutes();

  const date = String(formData.get("date") ?? "");
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const projectId = String(formData.get("projectId") ?? "") || null;
  const note = String(formData.get("note") ?? "").trim();

  if (!date || !from || !to) {
    return { error: "Date, from and to are required." };
  }

  if (projectId) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId: user.organizationId } });
    if (!project) return { error: "Project not found." };
  }

  const start = parse(date, from, offsetMin);
  const end = parse(date, to, offsetMin);

  if (end <= start) {
    return { error: "End time must be after start time." };
  }

  await prisma.timeEntry.create({
    data: { userId: user.id, organizationId: user.organizationId, projectId, note, start, end },
  });

  revalidatePath("/timesheet");
  revalidatePath("/dashboard");
  return {};
}
