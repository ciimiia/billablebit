import { prisma } from "@/lib/db";
import { getBearerToken, getUserFromApiToken } from "@/lib/apiToken";
import { getOffsetMinutes } from "@/lib/tz";
import { isWeekLocked } from "@/lib/timesheets";
import { checkBudgetAlerts } from "@/lib/budgetAlerts";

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

  const entry = await prisma.timeEntry.findFirst({ where: { userId: user.id, end: null } });
  if (!entry) return Response.json({ error: "No timer is running." }, { status: 404, headers: CORS_HEADERS });

  const offsetMin = await getOffsetMinutes();
  if (await isWeekLocked(entry.userId, entry.start, offsetMin)) {
    return Response.json(
      { error: "This week has been approved and is locked. Ask an admin to reopen it." },
      { status: 409, headers: CORS_HEADERS }
    );
  }

  await prisma.timeEntry.update({ where: { id: entry.id }, data: { end: new Date() } });
  if (entry.projectId) await checkBudgetAlerts(entry.projectId);

  return Response.json({ ok: true }, { headers: CORS_HEADERS });
}
