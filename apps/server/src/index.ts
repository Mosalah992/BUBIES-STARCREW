import Fastify from 'fastify';
import cors from '@fastify/cors';
import {
  ROUTES,
  createHealthPayload,
  healthResponseSchema,
  GAME_TITLE,
} from '@bubies/shared';
import { getEnv } from './config.js';
import { prisma } from './db.js';
import { registerRealtime } from './realtime/register.js';
import { registerWorldRoutes } from './world/world-routes.js';
import { registerAdminRoutes } from './world/admin-routes.js';
import { createSimulationEngine } from './engine/simulation-engine.js';
import { registerSimulationRoutes } from './engine/simulation-routes.js';
import { createOllamaClient } from './agent/ollama-client.js';
import { createAgentActionService } from './agent/agent-action-service.js';
import { createTaskScheduler } from './agent/task-scheduler.js';
import { createAgentRuntime } from './agent/agent-runtime.js';
import { createAgentOrchestrator } from './agent/agent-orchestrator.js';
import { registerAgentRoutes } from './agent/agent-routes.js';

async function main() {
  const env = getEnv();
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin:
      env.NODE_ENV === 'production'
        ? (env.CORS_ORIGIN?.split(',').map((o) => o.trim()).filter(Boolean) ??
            false)
        : true,
  });

  await registerRealtime(app);
  await registerWorldRoutes(app, prisma);
  await registerAdminRoutes(app, prisma);

  const engine = createSimulationEngine(prisma);
  await registerSimulationRoutes(app, engine);

  const ollama = createOllamaClient({
    baseUrl: env.OLLAMA_BASE_URL,
    model: env.OLLAMA_MODEL,
    timeoutMs: env.OLLAMA_TIMEOUT_MS,
  });
  const taskScheduler = createTaskScheduler(prisma);
  const agentActionService = createAgentActionService(prisma, taskScheduler);
  const agentRuntime = createAgentRuntime(prisma, ollama, agentActionService, taskScheduler);
  const agentOrchestrator = createAgentOrchestrator(prisma, agentRuntime);
  await registerAgentRoutes(app, ollama, agentRuntime, agentOrchestrator);

  app.get(ROUTES.health, async (_request, reply) => {
    await prisma.$queryRaw`SELECT 1`;
    const body = createHealthPayload();
    const parsed = healthResponseSchema.safeParse(body);
    if (!parsed.success) {
      reply.code(500);
      return { ok: false as const, error: 'health_schema' };
    }
    return reply.send(parsed.data);
  });

  app.get('/', async (_request, reply) => {
    return reply.send({
      service: 'starcrew-server',
      game: GAME_TITLE,
      health: ROUTES.health,
    });
  });

  try {
    await app.listen({ host: env.SERVER_HOST, port: env.SERVER_PORT });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
