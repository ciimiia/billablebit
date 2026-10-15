import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export function serializeEntry(e: {
  id: string;
  projectId: string | null;
  taskId: string | null;
  note: string;
  start: Date;
  end: Date | null;
  billable: boolean;
}): Prisma.InputJsonValue {
  return {
    id: e.id,
    projectId: e.projectId,
    taskId: e.taskId,
    note: e.note,
    start: e.start.toISOString(),
    end: e.end ? e.end.toISOString() : null,
    billable: e.billable,
  };
}

export async function logAudit(params: {
  organizationId: string;
  userId: string;
  userName: string;
  action: string;
  entity: string;
  entityId: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
}) {
  await prisma.auditLog.create({
    data: {
      organizationId: params.organizationId,
      userId: params.userId,
      userName: params.userName,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      before: params.before ?? undefined,
      after: params.after ?? undefined,
    },
  });
}
