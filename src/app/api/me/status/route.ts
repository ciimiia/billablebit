import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const [runningEntry, organization] = await Promise.all([
    prisma.timeEntry.findFirst({ where: { userId: user.id, end: null }, select: { id: true, start: true } }),
    prisma.organization.findUnique({ where: { id: user.organizationId }, select: { idleThresholdMinutes: true } }),
  ]);

  return Response.json({
    runningEntry: runningEntry ? { id: runningEntry.id, startedAt: runningEntry.start.toISOString() } : null,
    idleThresholdMinutes: organization?.idleThresholdMinutes ?? 10,
    reminder: {
      enabled: user.reminderEnabled,
      startTime: user.reminderStartTime,
      endTime: user.reminderEndTime,
    },
  });
}
