"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { KIOSK_COOKIE, KIOSK_MAX_AGE_SECONDS, createKioskSessionToken, verifyKioskSessionToken, verifyPin } from "@/lib/kiosk";
import { startClockForUser, stopClockForUser } from "@/lib/clock";

export type KioskUnlockState = { error?: string };

export async function unlockKioskAction(_prev: KioskUnlockState, formData: FormData): Promise<KioskUnlockState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) return { error: "Enter the device code." };

  const organization = await prisma.organization.findFirst({ where: { kioskCode: code, kioskEnabled: true } });
  if (!organization) return { error: "Invalid device code." };

  const token = await createKioskSessionToken({ organizationId: organization.id });
  (await cookies()).set(KIOSK_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/kiosk",
    maxAge: KIOSK_MAX_AGE_SECONDS,
  });

  revalidatePath("/kiosk");
  return {};
}

export async function exitKioskAction() {
  (await cookies()).delete(KIOSK_COOKIE);
  revalidatePath("/kiosk");
}

async function getKioskOrganizationId(): Promise<string | null> {
  const token = (await cookies()).get(KIOSK_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifyKioskSessionToken(token);
  return payload?.organizationId ?? null;
}

export type KioskPunchState = { error?: string; success?: boolean };

export async function kioskPunchAction(_prev: KioskPunchState, formData: FormData): Promise<KioskPunchState> {
  const organizationId = await getKioskOrganizationId();
  if (!organizationId) return { error: "Kiosk session expired." };

  const userId = String(formData.get("userId") ?? "");
  const pin = String(formData.get("pin") ?? "");
  if (!userId || !pin) return { error: "Enter your PIN." };

  const user = await prisma.user.findFirst({ where: { id: userId, organizationId, active: true } });
  if (!user || !user.pinHash) return { error: "PIN not set for this account." };

  const valid = await verifyPin(pin, user.pinHash);
  if (!valid) return { error: "Incorrect PIN." };

  const running = await prisma.timeEntry.findFirst({ where: { userId: user.id, end: null } });
  const result = running
    ? await stopClockForUser(user.id, running.id)
    : await startClockForUser(user, { projectId: null, taskId: null, note: "", billable: true, tagIds: [] });

  if (result.error) return { error: result.error };

  revalidatePath("/kiosk");
  revalidatePath("/dashboard");
  revalidatePath("/timesheet");
  return { success: true };
}
