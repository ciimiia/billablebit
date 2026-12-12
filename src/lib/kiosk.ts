import "server-only";
import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

export const KIOSK_COOKIE = "kiosk_session";
export const KIOSK_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days — a shared device stays unlocked until someone exits kiosk mode

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  const value = secret || (process.env.NODE_ENV === "production" ? undefined : "dev-only-insecure-secret");
  if (!value) throw new Error("AUTH_SECRET environment variable is required in production");
  return new TextEncoder().encode(value);
}

export function generateKioskCode(): string {
  // 6 uppercase alphanumeric characters, easy to type on a shared device.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[crypto.randomInt(alphabet.length)];
  return code;
}

export function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

export function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}

export type KioskSessionPayload = { organizationId: string };

export async function createKioskSessionToken(payload: KioskSessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${KIOSK_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifyKioskSessionToken(token: string): Promise<KioskSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.organizationId !== "string") return null;
    return { organizationId: payload.organizationId };
  } catch {
    return null;
  }
}
