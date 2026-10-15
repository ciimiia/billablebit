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

export type ProjectTaskResolution = { projectId: string | null; taskId: string | null; error?: string };

/**
 * Validates a submitted project/task pair against the organization. If a task is given,
 * the project is derived from the task (ignoring any mismatched projectId) so the two can
 * never end up inconsistent.
 */
export async function resolveProjectAndTask(
  projectIdRaw: string | null,
  taskIdRaw: string | null,
  organizationId: string
): Promise<ProjectTaskResolution> {
  if (taskIdRaw) {
    const task = await prisma.task.findFirst({
      where: { id: taskIdRaw, project: { organizationId } },
      select: { id: true, projectId: true },
    });
    if (!task) return { projectId: null, taskId: null, error: "Task not found." };
    return { projectId: task.projectId, taskId: task.id };
  }

  if (projectIdRaw) {
    const project = await prisma.project.findFirst({ where: { id: projectIdRaw, organizationId } });
    if (!project) return { projectId: null, taskId: null, error: "Project not found." };
  }

  return { projectId: projectIdRaw || null, taskId: null };
}
