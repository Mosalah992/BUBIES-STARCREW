import type { EventKind, EventLog, PrismaClient } from '@prisma/client';
import { getRealtimeHub } from '../realtime/hub.js';

type EventLogClient = Pick<PrismaClient, 'eventLog'>;

/**
 * Single path for station EventLog rows that should push {@link event_logged} over SSE.
 */
export async function createStationEventLog(
  prisma: EventLogClient,
  input: {
    stationId: string;
    kind: EventKind;
    message: string;
    payload?: Record<string, unknown>;
    agentId?: string | null;
    roomId?: string | null;
    incidentId?: string | null;
  },
): Promise<EventLog> {
  const row = await prisma.eventLog.create({
    data: {
      stationId: input.stationId,
      kind: input.kind,
      message: input.message,
      payload: JSON.stringify(input.payload ?? {}),
      agentId: input.agentId ?? null,
      roomId: input.roomId ?? null,
      incidentId: input.incidentId ?? null,
    },
  });
  getRealtimeHub()?.emitEventLogged(row);
  return row;
}
