"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { generateInviteToken, inviteExpiresAt } from "@/lib/invite";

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
