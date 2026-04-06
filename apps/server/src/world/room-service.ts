import type { PrismaClient } from '@prisma/client';
import type { RoomDto, RoomEffectSummary } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import { toRoomDto } from './serializers.js';

export type RoomUpdateInput = {
  description?: string;
  stateJson?: string;
  sortOrder?: number;
};

export function createRoomService(prisma: PrismaClient) {
  return {
    async listRooms(): Promise<RoomDto[]> {
      const stationId = await requireStationId(prisma);
      const rooms = await prisma.room.findMany({
        where: { stationId },
        orderBy: { sortOrder: 'asc' },
      });
      return rooms.map(toRoomDto);
    },

    async updateRoom(roomId: string, patch: RoomUpdateInput): Promise<RoomDto> {
      const stationId = await requireStationId(prisma);
      const room = await prisma.room.update({
        where: { id: roomId, stationId },
        data: {
          ...(patch.description !== undefined && { description: patch.description }),
          ...(patch.stateJson !== undefined && { stateJson: patch.stateJson }),
          ...(patch.sortOrder !== undefined && { sortOrder: patch.sortOrder }),
        },
      });
      return toRoomDto(room);
    },

    async getEffectSummary(roomId: string): Promise<RoomEffectSummary | null> {
      const stationId = await requireStationId(prisma);
      const room = await prisma.room.findFirst({
        where: { id: roomId, stationId },
      });
      if (!room) return null;

      let stateSnapshot: Record<string, number> = {};
      try {
        stateSnapshot = JSON.parse(room.stateJson) as Record<string, number>;
      } catch {
        stateSnapshot = {};
      }

      const hist = await prisma.agentActionHistory.findMany({
        where: { stationId, roomId: room.id },
        orderBy: { createdAt: 'desc' },
        take: 14,
        include: { agent: { select: { displayName: true } } },
      });

      const recentAgentActions = hist.map((h) => ({
        agentName: h.agent.displayName,
        actionKey: h.actionKey,
        outcome: h.outcome,
        summary: h.summary,
        createdAt: h.createdAt.toISOString(),
      }));

      const bits = recentAgentActions.slice(0, 4).map((a) => `${a.agentName}: ${a.summary}`);
      const narrative =
        bits.length > 0
          ? bits.join(' • ')
          : 'No recent crew actions logged in this room — just the hum of the station.';

      return {
        roomId: room.id,
        roomName: room.name,
        stateSnapshot,
        recentAgentActions,
        narrative,
      };
    },
  };
}
