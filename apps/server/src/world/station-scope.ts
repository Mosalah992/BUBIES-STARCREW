import type { PrismaClient } from '@prisma/client';

/** Single-station scope: STARCREW v1 uses the first (only) row. */
export async function requireStationId(prisma: PrismaClient): Promise<string> {
  const station = await prisma.station.findFirst({ orderBy: { createdAt: 'asc' } });
  if (!station) {
    throw Object.assign(new Error('No station in database — run migration and seed'), {
      code: 'STATION_MISSING',
      statusCode: 503,
    });
  }
  return station.id;
}
