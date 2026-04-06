import type { IncidentStatus, PrismaClient } from '@prisma/client';
import type { IncidentDto } from '@bubies/shared';
import { requireStationId } from './station-scope.js';
import { toIncidentDto } from './serializers.js';

export function createIncidentService(prisma: PrismaClient) {
  return {
    async listIncidents(): Promise<IncidentDto[]> {
      const stationId = await requireStationId(prisma);
      const rows = await prisma.incident.findMany({
        where: { stationId },
        orderBy: { openedAt: 'desc' },
      });
      return rows.map(toIncidentDto);
    },

    async updateIncidentStatus(
      incidentId: string,
      status: IncidentStatus,
    ): Promise<IncidentDto | null> {
      const stationId = await requireStationId(prisma);
      const row = await prisma.incident.findFirst({
        where: { id: incidentId, stationId },
      });
      if (!row) return null;
      const resolvedAt = status === 'RESOLVED' ? new Date() : null;
      const updated = await prisma.incident.update({
        where: { id: incidentId },
        data: {
          status,
          ...(status === 'RESOLVED' && { resolvedAt }),
          ...(status !== 'RESOLVED' && { resolvedAt: null }),
        },
      });
      return toIncidentDto(updated);
    },
  };
}
