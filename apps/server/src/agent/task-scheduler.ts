import type { PrismaClient, Task } from '@prisma/client';
import { EventKind } from '@prisma/client';
import { createStationEventLog } from '../world/event-log-notify.js';

export function createTaskScheduler(prisma: PrismaClient) {
  async function listQueue(stationId: string, agentId: string): Promise<Task[]> {
    return prisma.task.findMany({
      where: { stationId, assigneeId: agentId, status: 'TODO' },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async function getActive(stationId: string, agentId: string): Promise<Task | null> {
    return prisma.task.findFirst({
      where: { stationId, assigneeId: agentId, status: 'IN_PROGRESS' },
    });
  }

  /** Promote next TODO to IN_PROGRESS if none active. */
  async function ensureActiveTask(stationId: string, agentId: string): Promise<Task | null> {
    const active = await getActive(stationId, agentId);
    if (active) return active;
    const next = await prisma.task.findFirst({
      where: { stationId, assigneeId: agentId, status: 'TODO' },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    });
    if (!next) return null;
    return prisma.task.update({
      where: { id: next.id },
      data: { status: 'IN_PROGRESS' },
    });
  }

  async function completeActive(
    stationId: string,
    agentId: string,
    note?: string,
  ): Promise<Task | null> {
    const active = await getActive(stationId, agentId);
    if (!active) return null;
    return prisma.task.update({
      where: { id: active.id },
      data: {
        status: 'DONE',
        completedAt: new Date(),
        failureReason: note ?? null,
      },
    });
  }

  async function failActive(
    stationId: string,
    agentId: string,
    reason: string,
  ): Promise<Task | null> {
    const active = await getActive(stationId, agentId);
    if (!active) return null;
    return prisma.task.update({
      where: { id: active.id },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
        failureReason: reason,
      },
    });
  }

  /** Teeze vibes: cancel someone else's low-priority TODO. */
  async function sabotageForeignTodo(stationId: string, agentId: string): Promise<Task | null> {
    const victim = await prisma.task.findFirst({
      where: {
        stationId,
        status: 'TODO',
        NOT: { assigneeId: agentId },
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
    if (!victim) return null;
    return prisma.task.update({
      where: { id: victim.id },
      data: {
        status: 'CANCELLED',
        completedAt: new Date(),
        failureReason: 'Cancelled: cosmic indifference (Teeze ignored reality hard enough)',
      },
    });
  }

  async function logTaskEvent(input: {
    stationId: string;
    message: string;
    payload?: Record<string, unknown>;
    agentId?: string | null;
    roomId?: string | null;
    taskId?: string;
  }) {
    await createStationEventLog(prisma, {
      stationId: input.stationId,
      kind: EventKind.TASK,
      message: input.message,
      payload: { ...input.payload, taskId: input.taskId },
      agentId: input.agentId ?? null,
      roomId: input.roomId ?? null,
    });
  }

  return {
    listQueue,
    getActive,
    ensureActiveTask,
    completeActive,
    failActive,
    sabotageForeignTodo,
    logTaskEvent,
  };
}

export type TaskScheduler = ReturnType<typeof createTaskScheduler>;
