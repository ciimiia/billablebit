"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/password";
import { hashPin } from "@/lib/kiosk";
import { buildWorkingHoursFromFormData } from "@/lib/workingHours";

export type ProfileFormState = { error?: string; success?: boolean };

const PHONE_RE = /^[+()0-9 .-]{0,30}$/;

export async function updateProfileAction(
  _prev: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  const jobTitle = String(formData.get("jobTitle") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const locale = String(formData.get("locale") ?? "").trim() || null;
  const timezone = String(formData.get("timezone") ?? "").trim() || null;

  if (!name) {
    return { error: "Name is required." };
  }
  if (phone && !PHONE_RE.test(phone)) {
    return { error: "Phone number contains invalid characters." };
  }

  const workingHours = buildWorkingHoursFromFormData(formData);

  // Scoped to the caller's own id — a user can never edit anyone else's profile this way.
  await prisma.user.update({
    where: { id: user.id },
    data: { name, jobTitle, phone, locale, timezone, workingHours },
  });

  revalidatePath("/profile");
  revalidatePath("/team");
  revalidatePath("/dashboard");
  return { success: true };
}

export type PasswordFormState = { error?: string; success?: boolean };

export async function changePasswordAction(
  _prev: PasswordFormState,
  formData: FormData
): Promise<PasswordFormState> {
  const user = await requireUser();

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  if (newPassword.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }

  const fullUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const valid = await verifyPassword(currentPassword, fullUser.passwordHash);
  if (!valid) {
    return { error: "Current password is incorrect." };
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  return { success: true };
}

export type PinFormState = { error?: string; success?: boolean };

const PIN_RE = /^\d{4,8}$/;

export async function setPinAction(_prev: PinFormState, formData: FormData): Promise<PinFormState> {
  const user = await requireUser();

  const pin = String(formData.get("pin") ?? "");
  const confirmPin = String(formData.get("confirmPin") ?? "");

  if (!PIN_RE.test(pin)) {
    return { error: "PIN must be 4 to 8 digits." };
  }
  if (pin !== confirmPin) {
    return { error: "PINs do not match." };
  }

  const pinHash = await hashPin(pin);
  await prisma.user.update({ where: { id: user.id }, data: { pinHash } });

  return { success: true };
}

export async function clearPinAction() {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { pinHash: null } });
  revalidatePath("/profile");
}

export type AvatarUploadResult = { url?: string; error?: string };

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

export async function uploadAvatarAction(formData: FormData): Promise<AvatarUploadResult> {
  const user = await requireUser();

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return { error: "Avatar upload is not configured." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { error: "No file provided." };
  }
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return { error: "Only PNG, JPG and WebP images are supported." };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return { error: "Image must be 2 MB or smaller." };
  }

  const { put } = await import("@vercel/blob");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const blob = await put(`avatars/${user.id}-${Date.now()}.${ext}`, file, {
    access: "public",
    token,
    contentType: file.type,
  });

  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: blob.url } });

  revalidatePath("/profile");
  revalidatePath("/team");
  revalidatePath("/dashboard");

  return { url: blob.url };
}
