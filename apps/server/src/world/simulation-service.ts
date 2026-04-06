import type { PrismaClient } from '@prisma/client';
import { EventKind } from '@prisma/client';
import type { EventLogDto, SimulationResponse } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import {
  toIncidentDto,
  toResourceDto,
  toSimulationDto,
  toTaskDto,
} from './serializers.js';

export type SimulationPatch = {
  isPaused?: boolean;
  tickIntervalMs?: number;
  simTimeDelta?: number;
};

type EventSink = {
  appendEvent: (input: {
    kind: (typeof EventKind)[keyof typeof EventKind];
    message: string;
    payload?: Record<string, unknown>;
    agentId?: string | null;
    roomId?: string | null;
    incidentId?: string | null;
  }) => Promise<EventLogDto>;
};

export function createSimulationService(
  prisma: PrismaClient,
  events: EventSink,
) {
  async function snapshot(): Promise<SimulationResponse> {
    const stationId = await requireStationId(prisma);
    const [simulation, resources, tasks, incidents] = await prisma.$transaction([
      prisma.simulationState.findUniqueOrThrow({ where: { stationId } }),
      prisma.resourceState.findMany({
        where: { stationId },
        orderBy: [{ roomId: 'asc' }, { resourceKey: 'asc' }],
      }),
      prisma.task.findMany({
        where: { stationId },
        orderBy: [{ status: 'asc' }, { priority: 'desc' }],
      }),
      prisma.incident.findMany({
        where: { stationId },
        orderBy: { openedAt: 'desc' },
      }),
    ]);
    return {
      simulation: toSimulationDto(simulation),
      resources: resources.map(toResourceDto),
      tasks: tasks.map(toTaskDto),
      incidents: incidents.map(toIncidentDto),
    };
  }

  return {
    getSimulationSnapshot: snapshot,

    async patchSimulation(patch: SimulationPatch): Promise<SimulationResponse> {
      const stationId = await requireStationId(prisma);
      const data: {
        isPaused?: boolean;
        tickIntervalMs?: number;
        simTime?: { increment: number };
      } = {};
      if (patch.isPaused !== undefined) data.isPaused = patch.isPaused;
      if (patch.tickIntervalMs !== undefined) {
        data.tickIntervalMs = Math.max(100, patch.tickIntervalMs);
      }
      if (patch.simTimeDelta !== undefined && patch.simTimeDelta !== 0) {
        data.simTime = { increment: patch.simTimeDelta };
      }
      if (Object.keys(data).length > 0) {
        await prisma.simulationState.update({
          where: { stationId },
          data,
        });
      }
      return snapshot();
    },

    async advanceTick(opts?: { simDelta?: number }): Promise<SimulationResponse> {
      const stationId = await requireStationId(prisma);
      const state = await prisma.simulationState.findUniqueOrThrow({
        where: { stationId },
      });
      if (state.isPaused) {
        return snapshot();
      }
      const simDelta = opts?.simDelta ?? state.tickIntervalMs / 1000;
      const now = new Date();
      await prisma.simulationState.update({
        where: { stationId },
        data: {
          tickCount: { increment: 1 },
          simTime: { increment: simDelta },
          lastTickAt: now,
        },
      });
      const snap = await snapshot();
      await events.appendEvent({
        kind: EventKind.SIMULATION,
        message: `Tick ${snap.simulation.tickCount} (sim Δ ${simDelta})`,
        payload: {
          tickCount: snap.simulation.tickCount,
          simTime: snap.simulation.simTime,
        },
      });
      return snap;
    },

    async upsertResource(input: {
      resourceKey: string;
      value: number;
      unit?: string;
      roomId?: string | null;
    }): Promise<SimulationResponse> {
      const stationId = await requireStationId(prisma);
      const roomId = input.roomId ?? null;

      const existing = await prisma.resourceState.findFirst({
        where: { stationId, roomId, resourceKey: input.resourceKey },
      });

      if (existing) {
        await prisma.resourceState.update({
          where: { id: existing.id },
          data: {
            value: input.value,
            ...(input.unit !== undefined && { unit: input.unit }),
          },
        });
      } else {
        await prisma.resourceState.create({
          data: {
            stationId,
            roomId,
            resourceKey: input.resourceKey,
            value: input.value,
            unit: input.unit ?? '',
          },
        });
      }
      return snapshot();
    },
  };
}
