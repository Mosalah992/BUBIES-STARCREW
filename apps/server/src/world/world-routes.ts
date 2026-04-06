import type { FastifyInstance, FastifyReply } from 'fastify';
import type { PrismaClient } from '@prisma/client';
import { WORLD_API_ROUTES } from '@bubies/shared';
import { resetWorld } from './world-bootstrap.js';
import { createStationService } from './station-service.js';
import { createRoomService } from './room-service.js';
import { createAgentService } from './agent-service.js';
import { createEventService } from './event-service.js';
import { createSimulationService } from './simulation-service.js';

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

export async function registerWorldRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
) {
  const stations = createStationService(prisma);
  const rooms = createRoomService(prisma);
  const agents = createAgentService(prisma);
  const events = createEventService(prisma);
  const simulation = createSimulationService(prisma, events);

  app.get(WORLD_API_ROUTES.station, async (_req, reply) => {
    try {
      return await stations.getStationBundle();
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.get(WORLD_API_ROUTES.rooms, async (_req, reply) => {
    try {
      return { rooms: await rooms.listRooms() };
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.get<{ Params: { id: string } }>(
    WORLD_API_ROUTES.roomEffectSummary,
    async (req, reply) => {
      try {
        const summary = await rooms.getEffectSummary(req.params.id);
        if (!summary) return reply.code(404).send({ error: 'Room not found' });
        return summary;
      } catch (e) {
        return errReply(reply, e);
      }
    },
  );

  app.get(WORLD_API_ROUTES.agents, async (_req, reply) => {
    try {
      return { agents: await agents.listAgents() };
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.get<{ Params: { id: string } }>(
    `${WORLD_API_ROUTES.agents}/:id`,
    async (req, reply) => {
      try {
        const agent = await agents.getAgentById(req.params.id);
        if (!agent) return reply.code(404).send({ error: 'Agent not found' });
        return agent;
      } catch (e) {
        return errReply(reply, e);
      }
    },
  );

  app.get<{ Querystring: { limit?: string; cursor?: string } }>(
    WORLD_API_ROUTES.events,
    async (req, reply) => {
      try {
        const limit = req.query.limit
          ? Number.parseInt(req.query.limit, 10)
          : undefined;
        const before =
          req.query.cursor && !Number.isNaN(Date.parse(req.query.cursor))
            ? new Date(req.query.cursor)
            : undefined;
        return await events.listEvents({ limit, before });
      } catch (e) {
        return errReply(reply, e);
      }
    },
  );

  app.get(WORLD_API_ROUTES.simulation, async (_req, reply) => {
    try {
      return await simulation.getSimulationSnapshot();
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.post(WORLD_API_ROUTES.adminResetWorld, async (_req, reply) => {
    try {
      await resetWorld(prisma);
      const bundle = await stations.getStationBundle();
      return { ok: true as const, station: bundle.station.id, bundle };
    } catch (e) {
      return errReply(reply, e);
    }
  });
}
