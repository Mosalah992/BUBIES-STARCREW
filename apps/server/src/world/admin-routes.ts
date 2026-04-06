import type { FastifyInstance, FastifyReply } from 'fastify';
import type { PrismaClient } from '@prisma/client';
import { EventKind } from '@prisma/client';
import { WORLD_API_ROUTES } from '@bubies/shared';
import { getRealtimeHub, incidentRowToPayload } from '../realtime/hub.js';
import { createStationEventLog } from './event-log-notify.js';
import { requireStationId } from './station-scope.js';

function errReply(reply: FastifyReply, e: unknown) {
  if (
    e &&
    typeof e === 'object' &&
    'statusCode' in e &&
    typeof (e as { statusCode: unknown }).statusCode === 'number'
  ) {
    const status = (e as { statusCode: number }).statusCode;
    const msg = e instanceof Error ? e.message : 'error';
    return reply.code(status).send({ error: msg });
  }
  const msg = e instanceof Error ? e.message : 'Internal Server Error';
  return reply.code(500).send({ error: msg });
}

export async function registerAdminRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
) {
  app.post<{
    Body: {
      title: string;
      description?: string;
      roomId?: string | null;
    };
  }>(WORLD_API_ROUTES.adminIncident, async (req, reply) => {
    try {
      const stationId = await requireStationId(prisma);
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        return reply.code(400).send({ error: 'title is required' });
      }
      const description =
        typeof req.body?.description === 'string' ? req.body.description : '';
      let roomId: string | null = null;
      if (req.body?.roomId != null && req.body.roomId !== '') {
        const room = await prisma.room.findFirst({
          where: { id: req.body.roomId, stationId },
        });
        if (!room) {
          return reply.code(400).send({ error: 'roomId not found for this station' });
        }
        roomId = room.id;
      }

      const row = await prisma.incident.create({
        data: {
          stationId,
          title,
          description,
          roomId,
        },
      });

      await createStationEventLog(prisma, {
        stationId,
        kind: EventKind.INCIDENT,
        message: `Admin triggered: ${title}`,
        payload: { incidentId: row.id, source: 'admin' },
        roomId,
        incidentId: row.id,
      });

      getRealtimeHub()?.emitIncidentCreated(incidentRowToPayload(row));

      return { ok: true as const, incident: row };
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.post<{
    Body: {
      assigneeId: string;
      title: string;
      description?: string;
      targetRoomId?: string | null;
      priority?: number;
    };
  }>(WORLD_API_ROUTES.adminAssignTask, async (req, reply) => {
    try {
      const stationId = await requireStationId(prisma);
      const assigneeId =
        typeof req.body?.assigneeId === 'string' ? req.body.assigneeId : '';
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!assigneeId || !title) {
        return reply
          .code(400)
          .send({ error: 'assigneeId and title are required' });
      }

      const agent = await prisma.agent.findFirst({
        where: { id: assigneeId, stationId },
      });
      if (!agent) {
        return reply.code(400).send({ error: 'assigneeId not found' });
      }

      let targetRoomId: string | null = null;
      if (req.body?.targetRoomId != null && req.body.targetRoomId !== '') {
        const room = await prisma.room.findFirst({
          where: { id: req.body.targetRoomId, stationId },
        });
        if (!room) {
          return reply.code(400).send({ error: 'targetRoomId not found' });
        }
        targetRoomId = room.id;
      }

      const priority =
        typeof req.body?.priority === 'number' && !Number.isNaN(req.body.priority)
          ? Math.round(req.body.priority)
          : 5;
      const description =
        typeof req.body?.description === 'string' ? req.body.description : '';

      const task = await prisma.task.create({
        data: {
          stationId,
          title,
          description,
          assigneeId,
          targetRoomId,
          priority,
          status: 'TODO',
        },
      });

      await createStationEventLog(prisma, {
        stationId,
        kind: EventKind.TASK,
        message: `Task assigned to ${agent.displayName}: ${title}`,
        payload: { taskId: task.id, assigneeId, source: 'admin' },
        agentId: assigneeId,
        roomId: targetRoomId,
      });

      return { ok: true as const, task };
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.post<{
    Body: { agentId: string; autonomyEnabled: boolean };
  }>(WORLD_API_ROUTES.adminToggleAgentAutonomy, async (req, reply) => {
    try {
      const stationId = await requireStationId(prisma);
      const agentId =
        typeof req.body?.agentId === 'string' ? req.body.agentId : '';
      if (!agentId || typeof req.body?.autonomyEnabled !== 'boolean') {
        return reply
          .code(400)
          .send({ error: 'agentId and autonomyEnabled (boolean) required' });
      }

      const agent = await prisma.agent.findFirst({
        where: { id: agentId, stationId },
      });
      if (!agent) {
        return reply.code(404).send({ error: 'Agent not found' });
      }

      const updated = await prisma.agent.update({
        where: { id: agentId },
        data: { autonomyEnabled: req.body.autonomyEnabled },
      });

      await createStationEventLog(prisma, {
        stationId,
        kind: EventKind.SYSTEM,
        message: `${updated.displayName}: autonomy ${updated.autonomyEnabled ? 'ON' : 'OFF'} (admin)`,
        payload: { agentId, autonomyEnabled: updated.autonomyEnabled },
        agentId,
      });

      getRealtimeHub()?.emitAgentUpdated({
        agentId: updated.id,
        displayName: updated.displayName,
        activityStatus: updated.activityStatus,
        stateJson: updated.stateJson,
        currentRoomId: updated.currentRoomId,
        autonomyEnabled: updated.autonomyEnabled,
      });

      return {
        ok: true as const,
        agentId: updated.id,
        autonomyEnabled: updated.autonomyEnabled,
      };
    } catch (e) {
      return errReply(reply, e);
    }
  });
}
