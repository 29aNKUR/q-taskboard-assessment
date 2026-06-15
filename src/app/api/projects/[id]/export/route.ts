import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  unauthorized,
  forbidden,
  getProjectMembership,
  canEditTasks,
} from "@/lib/auth";
import { exportTasks, type ExportableTask } from "@/lib/airtable-export";
import { upsertByTaskId } from "@/lib/airtable-client";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const user = await getCurrentUser(req);
  if (!user) return unauthorized();

  const { id: projectId } = await params;
  const membership = await getProjectMembership(user.id, projectId);
  if (!membership) return forbidden("you are not a member of this project");
  if (!canEditTasks(membership.role)) {
    return forbidden("only admins and members can export tasks");
  }

  const tasks = await prisma.task.findMany({
    where: { projectId },
    include: { assignee: { select: { name: true } } },
  });

  const exportable: ExportableTask[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    assigneeName: t.assignee?.name ?? null,
  }));

  const result = await exportTasks(exportable, upsertByTaskId);

  return NextResponse.json({
    ok: result.failed.length === 0,
    exported: result.succeeded.length,
    failed: result.failed,
    total: result.total,
  });
}
