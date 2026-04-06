import type { FastifyInstance, FastifyReply } from 'fastify';
import type { SimulationEngine } from './simulation-engine.js';
import { SIM_ROUTES } from '@bubies/shared';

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

export async function registerSimulationRoutes(
  app: FastifyInstance,
  engine: SimulationEngine,
) {
  app.post(SIM_ROUTES.tick, async (_req, reply) => {
    try {
      const result = await engine.manualTick();
      return result;
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.post(SIM_ROUTES.pause, async (_req, reply) => {
    try {
      const result = await engine.pause();
      return { ok: true as const, ...result };
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.post(SIM_ROUTES.resume, async (_req, reply) => {
    try {
      const result = await engine.resume();
      return { ok: true as const, ...result };
    } catch (e) {
      return errReply(reply, e);
    }
  });

  app.post<{ Body: { tickIntervalMs: number } }>(
    SIM_ROUTES.speed,
    async (req, reply) => {
      try {
        const ms = req.body?.tickIntervalMs;
        if (typeof ms !== 'number' || ms < 100) {
          return reply.code(400).send({
            error: 'tickIntervalMs must be a number >= 100',
          });
        }
        const result = await engine.setSpeed(ms);
        return { ok: true as const, ...result };
      } catch (e) {
        return errReply(reply, e);
      }
    },
  );
}
