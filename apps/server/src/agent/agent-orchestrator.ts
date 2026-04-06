import type { PrismaClient } from '@prisma/client';
import type { AgentRunResult } from '@bubies/shared';
import { requireStationId } from '../world/station-scope.js';
import type { AgentRuntime } from './agent-runtime.js';

export function createAgentOrchestrator(
  prisma: PrismaClient,
  runtime: AgentRuntime,
) {
  async function runAllAgents(): Promise<{
    results: AgentRunResult[];
    totalDurationMs: number;
    errors: Array<{ agentId: string; error: string }>;
  }> {
    const start = Date.now();
    const stationId = await requireStationId(prisma);

    const agents = await prisma.agent.findMany({
      where: { stationId },
      orderBy: { displayName: 'asc' },
      select: { id: true, displayName: true },
    });

    const results: AgentRunResult[] = [];
    const errors: Array<{ agentId: string; error: string }> = [];

    for (const agent of agents) {
      try {
        const result = await runtime.runAgent(agent.id);
        results.push(result);
      } catch (e) {
        errors.push({
          agentId: agent.id,
          error: e instanceof Error ? e.message : 'Unknown error',
        });
      }
    }

    return {
      results,
      totalDurationMs: Date.now() - start,
      errors,
    };
  }

  return { runAllAgents };
}

export type AgentOrchestrator = ReturnType<typeof createAgentOrchestrator>;
