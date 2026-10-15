import "server-only";
import { prisma } from "@/lib/db";

const FAR_FUTURE = new Date(8640000000000000);

/** True if [start, end] (end=null means still running, i.e. open-ended) overlaps another entry for the same user. */
export async function hasOverlap(
  userId: string,
  start: Date,
  end: Date | null,
  excludeEntryId?: string
): Promise<boolean> {
  const conflict = await prisma.timeEntry.findFirst({
    where: {
      userId,
      ...(excludeEntryId ? { id: { not: excludeEntryId } } : {}),
      start: { lt: end ?? FAR_FUTURE },
      OR: [{ end: null }, { end: { gt: start } }],
    },
    select: { id: true },
  });
  return Boolean(conflict);
}
