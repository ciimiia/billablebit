import { prisma } from "@/lib/db";
import { getBearerToken, getUserFromApiToken } from "@/lib/apiToken";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  const token = getBearerToken(req);
  const user = token ? await getUserFromApiToken(token) : null;
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401, headers: CORS_HEADERS });

  const [runningEntry, organization, projects] = await Promise.all([
    prisma.timeEntry.findFirst({
      where: { userId: user.id, end: null },
      select: { id: true, start: true, note: true, projectId: true, taskId: true, project: { select: { name: true } }, task: { select: { name: true } } },
    }),
    prisma.organization.findUnique({ where: { id: user.organizationId }, select: { name: true } }),
    prisma.project.findMany({
      where: { organizationId: user.organizationId, archived: false },
      include: { tasks: { where: { archived: false }, select: { id: true, name: true }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return Response.json(
    {
      userName: user.name,
      organizationName: organization?.name ?? "",
      runningEntry: runningEntry
        ? {
            id: runningEntry.id,
            startedAt: runningEntry.start.toISOString(),
            note: runningEntry.note,
            projectId: runningEntry.projectId,
            projectName: runningEntry.project?.name ?? null,
            taskId: runningEntry.taskId,
            taskName: runningEntry.task?.name ?? null,
          }
        : null,
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        defaultBillable: p.defaultBillable,
        tasks: p.tasks,
      })),
    },
    { headers: CORS_HEADERS }
  );
}
