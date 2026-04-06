import type { FastifyInstance } from 'fastify';
import { AGENT_AI_ROUTES } from '@bubies/shared';
import type { OllamaClient } from './ollama-client.js';
import type { AgentRuntime } from './agent-runtime.js';
import type { AgentOrchestrator } from './agent-orchestrator.js';

function errReply(reply: { code: (n: number) => unknown; send: (b: unknown) => unknown }, status: number, msg: string) {
  (reply as { code: (n: number) => typeof reply }).code(status);
  return (reply as { send: (b: unknown) => unknown }).send({ error: msg });
}

export async function registerAgentRoutes(
  app: FastifyInstance,
  ollama: OllamaClient,
  runtime: AgentRuntime,
  orchestrator: AgentOrchestrator,
) {
  app.get(AGENT_AI_ROUTES.ollamaHealth, async (_req, _reply) => {
    return ollama.healthCheck();
  });

  app.get(AGENT_AI_ROUTES.agentRuntime, async (req, reply) => {
    const { id } = req.params as { id: string };
    const info = await runtime.getAgentRuntimeInfo(id);
    if (!info) return errReply(reply, 404, 'Agent not found');
    return info;
  });

  app.post(AGENT_AI_ROUTES.agentRun, async (req, reply) => {
    const { id } = req.params as { id: string };
    try {
      const result = await runtime.runAgent(id);
      return result;
    } catch (e: unknown) {
      const err = e as { statusCode?: number; message?: string };
      if (err.statusCode === 404) return errReply(reply, 404, 'Agent not found');
      throw e;
    }
  });

  app.post(AGENT_AI_ROUTES.agentsRunAll, async (_req, _reply) => {
    const result = await orchestrator.runAllAgents();
    return result;
  });
}
