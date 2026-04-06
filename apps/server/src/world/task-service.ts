import type { PrismaClient, TaskStatus } from '@prisma/client';
import type { TaskDto } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import { toTaskDto } from './serializers.js';

export function createTaskService(prisma: PrismaClient) {
  return {
    async listTasks(): Promise<TaskDto[]> {
      const stationId = await requireStationId(prisma);
      const rows = await prisma.task.findMany({
        where: { stationId },
        orderBy: [{ status: 'asc' }, { priority: 'desc' }],
      });
      return rows.map(toTaskDto);
    },

    async updateTask(
      taskId: string,
      patch: {
        status?: TaskStatus;
        assigneeId?: string | null;
        targetRoomId?: string | null;
        priority?: number;
      },
    ): Promise<TaskDto | null> {
      const stationId = await requireStationId(prisma);
      const row = await prisma.task.findFirst({
        where: { id: taskId, stationId },
      });
      if (!row) return null;
      let completedAt: Date | null | undefined;
      if (patch.status !== undefined) {
        if (patch.status === 'DONE' || patch.status === 'CANCELLED') {
          completedAt = new Date();
        } else {
          completedAt = null;
        }
      }
      const updated = await prisma.task.update({
        where: { id: taskId },
        data: {
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.assigneeId !== undefined && {
            assigneeId: patch.assigneeId,
          }),
          ...(patch.targetRoomId !== undefined && {
            targetRoomId: patch.targetRoomId,
          }),
          ...(patch.priority !== undefined && { priority: patch.priority }),
          ...(completedAt !== undefined && { completedAt }),
        },
      });
      return toTaskDto(updated);
    },
  };
}
