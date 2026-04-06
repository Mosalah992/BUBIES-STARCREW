import { PrismaClient } from '@prisma/client';
import { bootstrapWorld } from '../src/world/world-bootstrap.js';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.station.count();
  if (existing > 0) {
    console.info(
      '[seed] Skipped — a station already exists. Use POST /admin/reset-world to rebuild.',
    );
    return;
  }
  await bootstrapWorld(prisma);
  console.info('[seed] Initial world created.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
