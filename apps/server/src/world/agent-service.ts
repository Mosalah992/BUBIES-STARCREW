import type { PrismaClient } from '@prisma/client';
import type { AgentDetailDto, AgentSummaryDto } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import { toAgentDetailDto, toAgentSummaryDto } from './serializers.js';

export type AgentUpdateInput = {
  currentRoomId?: string | null;
  activityStatus?: string;
  stateJson?: string;
};

async function loadAgentDetail(
  prisma: PrismaClient,
  stationId: string,
  agentId: string,
): Promise<AgentDetailDto | null> {
  const agent = await prisma.agent.findFirst({
    where: { id: agentId, stationId },
    include: {
      currentRoom: { select: { name: true } },
      memories: { orderBy: { createdAt: 'desc' }, take: 50 },
      speechLogs: { orderBy: { createdAt: 'desc' }, take: 28 },
    },
  });
  if (!agent) return null;
  return toAgentDetailDto(
    agent,
    agent.currentRoom?.name ?? null,
    agent.memories,
    agent.speechLogs,
  );
}

export function createAgentService(prisma: PrismaClient) {
  return {
    async listAgents(): Promise<AgentSummaryDto[]> {
      const stationId = await requireStationId(prisma);
      const agents = await prisma.agent.findMany({
        where: { stationId },
        include: { currentRoom: { select: { name: true } } },
        orderBy: { displayName: 'asc' },
      });
      return agents.map((a) =>
        toAgentSummaryDto(a, a.currentRoom?.name ?? null),
      );
    },

    async getAgentById(agentId: string): Promise<AgentDetailDto | null> {
      const stationId = await requireStationId(prisma);
      return loadAgentDetail(prisma, stationId, agentId);
    },

    async updateAgent(
      agentId: string,
      patch: AgentUpdateInput,
    ): Promise<AgentDetailDto | null> {
      const stationId = await requireStationId(prisma);
      const exists = await prisma.agent.findFirst({
        where: { id: agentId, stationId },
        select: { id: true },
      });
      if (!exists) return null;
      await prisma.agent.update({
        where: { id: agentId },
        data: {
          ...(patch.currentRoomId !== undefined && {
            currentRoomId: patch.currentRoomId,
          }),
          ...(patch.activityStatus !== undefined && {
            activityStatus: patch.activityStatus,
          }),
          ...(patch.stateJson !== undefined && { stateJson: patch.stateJson }),
        },
      });
      return loadAgentDetail(prisma, stationId, agentId);
    },

    async addMemory(agentId: string, body: string, salience = 0): Promise<void> {
      const stationId = await requireStationId(prisma);
      const agent = await prisma.agent.findFirst({
        where: { id: agentId, stationId },
        select: { id: true },
      });
      if (!agent) {
        throw Object.assign(new Error('Agent not found'), {
          code: 'NOT_FOUND',
          statusCode: 404,
        });
      }
      await prisma.agentMemory.create({
        data: { agentId, body, salience },
      });
    },
  };
}
