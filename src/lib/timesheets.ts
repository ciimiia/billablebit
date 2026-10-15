import "server-only";
import { prisma } from "@/lib/db";
import { startOfWeek } from "@/lib/tz";

/** Parses a "w" search-param (YYYY-MM-DD anchor date, or today) into that week's Monday start. */
export function weekStartFromParam(w: string | undefined, offsetMin: number): Date {
  const anchor = w ? new Date(`${w}T12:00:00Z`) : new Date();
  return startOfWeek(anchor, offsetMin);
}

/** True if the week containing `date` has an APPROVED timesheet for this user, i.e. is locked. */
export async function isWeekLocked(userId: string, date: Date, offsetMin: number): Promise<boolean> {
  const weekStart = startOfWeek(date, offsetMin);
  const timesheet = await prisma.timesheet.findUnique({
    where: { userId_weekStart: { userId, weekStart } },
    select: { status: true },
  });
  return timesheet?.status === "APPROVED";
}
