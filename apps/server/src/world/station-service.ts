import type { PrismaClient } from '@prisma/client';
import type { StationBundle } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import {
  toAgentSummaryDto,
  toRoomDto,
  toSimulationDto,
  toStationMeta,
} from './serializers.js';

export function createStationService(prisma: PrismaClient) {
  return {
    async getStationBundle(): Promise<StationBundle> {
      const stationId = await requireStationId(prisma);
      const [station, rooms, agents, simulation, openIncidents, tasksActive] =
        await prisma.$transaction([
          prisma.station.findUniqueOrThrow({ where: { id: stationId } }),
          prisma.room.findMany({
            where: { stationId },
            orderBy: { sortOrder: 'asc' },
          }),
          prisma.agent.findMany({
            where: { stationId },
            include: { currentRoom: { select: { name: true } } },
            orderBy: { displayName: 'asc' },
          }),
          prisma.simulationState.findUniqueOrThrow({
            where: { stationId },
          }),
          prisma.incident.count({
            where: { stationId, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
          }),
          prisma.task.count({
            where: {
              stationId,
              status: { in: ['TODO', 'IN_PROGRESS'] },
            },
          }),
        ]);

      return {
        station: toStationMeta(station),
        rooms: rooms.map(toRoomDto),
        agents: agents.map((a) =>
          toAgentSummaryDto(a, a.currentRoom?.name ?? null),
        ),
        simulation: toSimulationDto(simulation),
        tallies: {
          openIncidents,
          tasksActive,
        },
      };
    },
  };
}
