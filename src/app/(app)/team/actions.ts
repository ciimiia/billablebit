"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/password";

export type AddMemberState = { error?: string };

export async function addMemberAction(_prev: AddMemberState, formData: FormData): Promise<AddMemberState> {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "EMPLOYEE") === "ADMIN" ? "ADMIN" : "EMPLOYEE";

  if (!name || !email || !password) {
    return { error: "Name, email and password are required." };
  }
  if (password.length < 8) {
    return { error: "Temporary password must be at least 8 characters." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "A user with that email already exists." };
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.create({ data: { name, email, passwordHash, role, companyId: admin.companyId } });

  revalidatePath("/team");
  return {};
}

export async function setActiveAction(id: string, active: boolean) {
  const admin = await requireAdmin();
  if (id === admin.id && !active) {
    throw new Error("You cannot deactivate yourself.");
  }

  const result = await prisma.user.updateMany({
    where: { id, companyId: admin.companyId },
    data: { active },
  });
  if (result.count === 0) {
    throw new Error("User not found.");
  }

  revalidatePath("/team");
}
