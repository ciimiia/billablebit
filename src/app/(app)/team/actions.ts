"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { generateInviteToken, inviteExpiresAt } from "@/lib/invite";
import { generateKioskCode } from "@/lib/kiosk";

export type InviteState = { error?: string; inviteToken?: string };

export async function createInviteAction(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const admin = await requireAdmin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "EMPLOYEE") === "ADMIN" ? "ADMIN" : "EMPLOYEE";

  if (!email) {
    return { error: "Email is required." };
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return { error: "A user with that email already exists." };
  }

  const pendingInvite = await prisma.invite.findFirst({
    where: { email, organizationId: admin.organizationId, acceptedAt: null, expiresAt: { gt: new Date() } },
  });
  if (pendingInvite) {
    return { error: "An invite is already pending for this email." };
  }

  const invite = await prisma.invite.create({
    data: {
      email,
      role,
      organizationId: admin.organizationId,
      invitedByName: admin.name,
      token: generateInviteToken(),
      expiresAt: inviteExpiresAt(),
    },
  });

  revalidatePath("/team");
  return { inviteToken: invite.token };
}

export async function revokeInviteAction(inviteId: string) {
  const admin = await requireAdmin();

  const result = await prisma.invite.deleteMany({
    where: { id: inviteId, organizationId: admin.organizationId },
  });
  if (result.count === 0) {
    throw new Error("Invite not found.");
  }

  revalidatePath("/team");
}

export type OrgSettingsFormState = { error?: string };

export async function updateOrganizationSettingsAction(
  _prev: OrgSettingsFormState,
  formData: FormData
): Promise<OrgSettingsFormState> {
  const admin = await requireAdmin();

  const tolerancePercent = Number(formData.get("tolerancePercent") ?? NaN);
  const fiscalMonthStartDay = Number(formData.get("fiscalMonthStartDay") ?? NaN);
  const targetHourlyRateRaw = String(formData.get("targetHourlyRate") ?? "").trim();
  const idleThresholdMinutes = Number(formData.get("idleThresholdMinutes") ?? NaN);

  if (!Number.isFinite(tolerancePercent) || tolerancePercent < 0 || tolerancePercent > 100) {
    return { error: "Tolerance percent must be between 0 and 100." };
  }
  if (!Number.isInteger(fiscalMonthStartDay) || fiscalMonthStartDay < 1 || fiscalMonthStartDay > 28) {
    return { error: "Fiscal month boundary must be a whole day between 1 and 28." };
  }
  if (!Number.isInteger(idleThresholdMinutes) || idleThresholdMinutes < 1 || idleThresholdMinutes > 180) {
    return { error: "Idle threshold must be a whole number of minutes between 1 and 180." };
  }

  let targetHourlyRateCents: number | null = null;
  if (targetHourlyRateRaw) {
    const n = Number(targetHourlyRateRaw);
    if (!Number.isFinite(n) || n < 0) {
      return { error: "Target hourly rate must be a positive number." };
    }
    targetHourlyRateCents = Math.round(n * 100);
  }

  const companyName = String(formData.get("companyName") ?? "").trim() || null;
  const companyAddress = String(formData.get("companyAddress") ?? "").trim() || null;
  const logoUrl = String(formData.get("logoUrl") ?? "").trim() || null;

  await prisma.organization.update({
    where: { id: admin.organizationId },
    data: {
      tolerancePercent,
      fiscalMonthStartDay,
      targetHourlyRateCents,
      companyName,
      companyAddress,
      logoUrl,
      idleThresholdMinutes,
    },
  });

  revalidatePath("/team");
  return {};
}

export type KioskSettingsResult = { kioskEnabled: boolean; kioskCode: string | null };

export async function regenerateKioskCodeAction(): Promise<KioskSettingsResult> {
  const admin = await requireAdmin();

  let code = generateKioskCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const taken = await prisma.organization.findUnique({ where: { kioskCode: code } });
    if (!taken) break;
    code = generateKioskCode();
  }

  const organization = await prisma.organization.update({
    where: { id: admin.organizationId },
    data: { kioskCode: code, kioskEnabled: true },
  });

  revalidatePath("/team");
  return { kioskEnabled: organization.kioskEnabled, kioskCode: organization.kioskCode };
}

export async function setKioskEnabledAction(enabled: boolean): Promise<KioskSettingsResult> {
  const admin = await requireAdmin();

  const current = await prisma.organization.findUniqueOrThrow({ where: { id: admin.organizationId } });
  const data = enabled && !current.kioskCode ? { kioskEnabled: true, kioskCode: generateKioskCode() } : { kioskEnabled: enabled };

  const organization = await prisma.organization.update({ where: { id: admin.organizationId }, data });

  revalidatePath("/team");
  return { kioskEnabled: organization.kioskEnabled, kioskCode: organization.kioskCode };
}

export async function setActiveAction(id: string, active: boolean) {
  const admin = await requireAdmin();
  if (id === admin.id && !active) {
    throw new Error("You cannot deactivate yourself.");
  }

  const result = await prisma.user.updateMany({
    where: { id, organizationId: admin.organizationId },
    data: { active },
  });
  if (result.count === 0) {
    throw new Error("User not found.");
  }

  revalidatePath("/team");
}
