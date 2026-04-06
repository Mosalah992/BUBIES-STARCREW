import type { PrismaClient } from '@prisma/client';
import { EventKind } from '@prisma/client';
import type { TickResult } from '@bubies/shared';
import { requireStationId } from '../world/station-scope.js';
import { createStationEventLog } from '../world/event-log-notify.js';
import { getRealtimeHub } from '../realtime/hub.js';
import { tickRoom } from './room-simulation.js';
import { evaluateIncidents, commitIncidents } from './incident-engine.js';
import { round } from './math.js';

/**
 * Execute one full world tick:
 *  1. Read simulation state (bail if paused)
 *  2. Advance clock
 *  3. Tick each room (mutate stateJson, collect events)
 *  4. Update station-level resources from room state
 *  5. Evaluate and commit incidents
 *  6. Write event log entries
 *  7. Return a TickResult summary
 */
export async function executeWorldTick(prisma: PrismaClient): Promise<TickResult> {
  const stationId = await requireStationId(prisma);

  const simState = await prisma.simulationState.findUniqueOrThrow({
    where: { stationId },
  });

  if (simState.isPaused) {
    return {
      tickCount: simState.tickCount,
      simTime: simState.simTime,
      isPaused: true,
      roomChanges: [],
      newEvents: [],
      newIncidents: [],
    };
  }

  const dt = simState.tickIntervalMs / 1000;
  const now = new Date();

  const updated = await prisma.simulationState.update({
    where: { stationId },
    data: {
      tickCount: { increment: 1 },
      simTime: { increment: dt },
      lastTickAt: now,
    },
  });

  const rooms = await prisma.room.findMany({
    where: { stationId },
    orderBy: { sortOrder: 'asc' },
  });

  const allEvents: string[] = [];
  const roomChanges: TickResult['roomChanges'] = [];

  for (const room of rooms) {
    let beforeState: Record<string, number>;
    try {
      beforeState = JSON.parse(room.stateJson);
    } catch {
      beforeState = {};
    }

    const result = tickRoom(room.name, room.stateJson, dt);

    await prisma.room.update({
      where: { id: room.id },
      data: { stateJson: JSON.stringify(result.state) },
    });

    const deltas: Record<string, number> = {};
    for (const key of Object.keys(result.state)) {
      const before = beforeState[key] ?? 0;
      const after = result.state[key] ?? 0;
      deltas[key] = round(after - before, 2);
    }

    roomChanges.push({
      roomId: room.id,
      roomName: room.name,
      before: beforeState,
      after: result.state,
      deltas,
    });

    for (const msg of result.events) {
      allEvents.push(msg);
      await createStationEventLog(prisma, {
        stationId,
        kind: EventKind.SIMULATION,
        message: msg,
        roomId: room.id,
        payload: { roomName: room.name, tick: updated.tickCount },
      });
    }
  }

  await syncStationResources(prisma, stationId, rooms, roomChanges);

  const freshRooms = await prisma.room.findMany({
    where: { stationId },
    select: { id: true, name: true, stateJson: true },
  });
  const generatedIncidents = evaluateIncidents(freshRooms, dt);
  const incidentIds = await commitIncidents(prisma, stationId, generatedIncidents);

  await createStationEventLog(prisma, {
    stationId,
    kind: EventKind.SIMULATION,
    message: `Tick ${updated.tickCount} complete (Δ${dt}s). ${allEvents.length} events, ${incidentIds.length} incidents.`,
    payload: {
      tickCount: updated.tickCount,
      simTime: round(updated.simTime, 2),
      roomEventCount: allEvents.length,
      newIncidentCount: incidentIds.length,
    },
  });

  const hub = getRealtimeHub();
  hub?.emitSimulationUpdated({
    tickCount: updated.tickCount,
    simTime: round(updated.simTime, 2),
    isPaused: false,
    tickIntervalMs: updated.tickIntervalMs,
  });
  for (const ch of roomChanges) {
    const changedKeys = Object.keys(ch.deltas).filter(
      (k) => Math.abs(ch.deltas[k] ?? 0) > 0.0001,
    );
    hub?.emitRoomUpdated({
      roomId: ch.roomId,
      name: ch.roomName,
      changedKeys,
      stateJson: JSON.stringify(ch.after),
    });
  }

  return {
    tickCount: updated.tickCount,
    simTime: round(updated.simTime, 2),
    isPaused: false,
    roomChanges,
    newEvents: allEvents,
    newIncidents: generatedIncidents.map((i) => i.title),
  };
}

/**
 * Derive station-level resource gauges from the latest room states.
 */
async function syncStationResources(
  prisma: PrismaClient,
  stationId: string,
  rooms: Array<{ id: string; name: string }>,
  changes: TickResult['roomChanges'],
) {
  const stateByName = new Map(
    changes.map((c) => [c.roomName, c.after] as const),
  );

  const hydroState = stateByName.get('Hydroponics Garden');
  const medState = stateByName.get('Med Bay');
  const workshopState = stateByName.get('Workshop / Science Lab');
  const loungeState = stateByName.get('Lounge / Rec Room');

  const hydroRoom = rooms.find((r) => r.name === 'Hydroponics Garden');
  const medRoom = rooms.find((r) => r.name === 'Med Bay');
  const loungeRoom = rooms.find((r) => r.name === 'Lounge / Rec Room');

  const upserts: Array<{
    resourceKey: string;
    value: number;
    unit: string;
    roomId: string | null;
  }> = [];

  if (hydroState) {
    upserts.push({
      resourceKey: 'biomass_yield',
      value: round(hydroState.growth ?? 0),
      unit: 'index',
      roomId: hydroRoom?.id ?? null,
    });
  }
  if (medState) {
    upserts.push({
      resourceKey: 'med_supplies',
      value: round(medState.supplyLevel ?? 0),
      unit: '%',
      roomId: medRoom?.id ?? null,
    });
  }
  if (workshopState) {
    const powerPct = round(100 - (workshopState.powerUsage ?? 50));
    const existing = await prisma.resourceState.findFirst({
      where: { stationId, roomId: null, resourceKey: 'grid_power' },
    });
    const blended = existing ? round((existing.value + powerPct) / 2) : powerPct;
    upserts.push({
      resourceKey: 'grid_power',
      value: blended,
      unit: '%',
      roomId: null,
    });
  }
  if (loungeState) {
    const moraleIndex = round(58 + (loungeState.moraleDrift ?? 0));
    upserts.push({
      resourceKey: 'crew_morale',
      value: moraleIndex,
      unit: 'index',
      roomId: loungeRoom?.id ?? null,
    });
  }

  for (const u of upserts) {
    const existing = await prisma.resourceState.findFirst({
      where: { stationId, roomId: u.roomId, resourceKey: u.resourceKey },
    });
    if (existing) {
      await prisma.resourceState.update({
        where: { id: existing.id },
        data: { value: u.value, unit: u.unit },
      });
    } else {
      await prisma.resourceState.create({
        data: { stationId, roomId: u.roomId, resourceKey: u.resourceKey, value: u.value, unit: u.unit },
      });
    }
  }
}
