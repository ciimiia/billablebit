import "server-only";
import crypto from "crypto";
import { prisma } from "@/lib/db";

export function generateApiToken(): string {
  return "bb_" + crypto.randomBytes(24).toString("hex");
}

export function hashApiToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function getUserFromApiToken(token: string) {
  if (!token) return null;
  const record = await prisma.apiToken.findUnique({ where: { tokenHash: hashApiToken(token) }, include: { user: true } });
  if (!record || !record.user.active) return null;

  prisma.apiToken.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return record.user;
}

export function getBearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}
