import type { EventKind, PrismaClient } from '@prisma/client';
import type { EventLogDto } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import { createStationEventLog } from './event-log-notify.js';
import { toEventDto } from './serializers.js';

export function createEventService(prisma: PrismaClient) {
  return {
    async listEvents(opts: {
      limit?: number;
      before?: Date;
    }): Promise<{ events: EventLogDto[]; nextCursor: string | null }> {
      const stationId = await requireStationId(prisma);
      const limit = Math.min(Math.max(opts.limit ?? 100, 1), 500);
      const rows = await prisma.eventLog.findMany({
        where: {
          stationId,
          ...(opts.before && { occurredAt: { lt: opts.before } }),
        },
        orderBy: { occurredAt: 'desc' },
        take: limit + 1,
      });
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const last = page[page.length - 1];
      return {
        events: page.map(toEventDto),
        nextCursor:
          hasMore && last ? last.occurredAt.toISOString() : null,
      };
    },

    async appendEvent(input: {
      kind: EventKind;
      message: string;
      payload?: Record<string, unknown>;
      agentId?: string | null;
      roomId?: string | null;
      incidentId?: string | null;
    }): Promise<EventLogDto> {
      const stationId = await requireStationId(prisma);
      const row = await createStationEventLog(prisma, {
        stationId,
        kind: input.kind,
        message: input.message,
        payload: input.payload ?? {},
        agentId: input.agentId ?? null,
        roomId: input.roomId ?? null,
        incidentId: input.incidentId ?? null,
      });
      return toEventDto(row);
    },
  };
}
