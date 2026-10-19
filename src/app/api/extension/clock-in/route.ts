import { prisma } from "@/lib/db";
import { getBearerToken, getUserFromApiToken } from "@/lib/apiToken";
import { getOffsetMinutes } from "@/lib/tz";
import { resolveProjectAndTask } from "@/lib/entryValidation";
import { isWeekLocked } from "@/lib/timesheets";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  const token = getBearerToken(req);
  const user = token ? await getUserFromApiToken(token) : null;
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401, headers: CORS_HEADERS });

  const running = await prisma.timeEntry.findFirst({ where: { userId: user.id, end: null } });
  if (running) return Response.json({ error: "A timer is already running." }, { status: 409, headers: CORS_HEADERS });

  const offsetMin = await getOffsetMinutes();
  if (await isWeekLocked(user.id, new Date(), offsetMin)) {
    return Response.json(
      { error: "This week has been approved and is locked. Ask an admin to reopen it." },
      { status: 409, headers: CORS_HEADERS }
    );
  }

  const body = await req.json().catch(() => ({}));
  const resolved = await resolveProjectAndTask(body.projectId || null, body.taskId || null, user.organizationId);
  if (resolved.error) return Response.json({ error: resolved.error }, { status: 400, headers: CORS_HEADERS });

  const note = String(body.note ?? "").trim();
  const billable = body.billable !== false;

  const entry = await prisma.timeEntry.create({
    data: {
      userId: user.id,
      organizationId: user.organizationId,
      projectId: resolved.projectId,
      taskId: resolved.taskId,
      note,
      billable,
      start: new Date(),
    },
  });

  return Response.json({ id: entry.id, startedAt: entry.start.toISOString() }, { headers: CORS_HEADERS });
}
