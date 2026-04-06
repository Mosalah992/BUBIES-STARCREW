import type { Prisma, PrismaClient } from '@prisma/client';
import { AgentRole, EventKind } from '@prisma/client';
import { createStationEventLog } from './event-log-notify.js';
import {
  HYDROPONICS_DEFAULTS,
  MED_BAY_DEFAULTS,
  WORKSHOP_DEFAULTS,
  LOUNGE_DEFAULTS,
  type RoomName,
} from '@bubies/shared';

const STATION_NAME = 'BUBIES: STARCREW — Main Habitat';

const ROOM_STATE_SEED: Record<RoomName, Record<string, number>> = {
  'Hydroponics Garden': { ...HYDROPONICS_DEFAULTS },
  'Med Bay': { ...MED_BAY_DEFAULTS },
  'Workshop / Science Lab': { ...WORKSHOP_DEFAULTS },
  'Lounge / Rec Room': { ...LOUNGE_DEFAULTS },
};

const ROOM_SEED = [
  { name: 'Hydroponics Garden', sortOrder: 0, description: 'Algae tanks, vine racks, humidity control.' },
  { name: 'Med Bay', sortOrder: 1, description: 'Diagnostics, stabilization, emergency care.' },
  {
    name: 'Workshop / Science Lab',
    sortOrder: 2,
    description: 'Fabrication bench, spectrometer corner, spare EVA parts.',
  },
  { name: 'Lounge / Rec Room', sortOrder: 3, description: 'Screens, synth-café, zero-G beanbags.' },
] as const;

const AGENT_SEED: Array<{
  displayName: string;
  role: AgentRole;
  roomName: (typeof ROOM_SEED)[number]['name'];
  memory: string;
  activityStatus: string;
}> = [
  {
    displayName: 'Sumaya',
    role: AgentRole.GARDENER,
    roomName: 'Hydroponics Garden',
    memory: 'Remember: rotate nutrient mix C on Tuesdays.',
    activityStatus: 'tending trays',
  },
  {
    displayName: 'Minx',
    role: AgentRole.DOCTOR,
    roomName: 'Med Bay',
    memory: 'Crew baseline vitals logged; Teeze dodged check-in again.',
    activityStatus: 'chart review',
  },
  {
    displayName: 'Lilhade',
    role: AgentRole.TECHNICIAN,
    roomName: 'Workshop / Science Lab',
    memory: 'Calibration drift on mass spectrometer — queued for next cycle.',
    activityStatus: 'bench work',
  },
  {
    displayName: 'Teeze',
    role: AgentRole.SLACKER,
    roomName: 'Lounge / Rec Room',
    memory: 'If anyone asks, the grinder was already broken.',
    activityStatus: 'lounging',
  },
];

export async function clearWorld(prisma: PrismaClient | Prisma.TransactionClient) {
  await prisma.eventLog.deleteMany();
  await prisma.agentActionHistory.deleteMany();
  await prisma.task.deleteMany();
  await prisma.agentMemory.deleteMany();
  await prisma.agentSpeechLog.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.resourceState.deleteMany();
  await prisma.simulationState.deleteMany();
  await prisma.room.deleteMany();
  await prisma.station.deleteMany();
}

export async function bootstrapWorld(prisma: PrismaClient | Prisma.TransactionClient) {
  const station = await prisma.station.create({
    data: { name: STATION_NAME },
  });

  const rooms = await Promise.all(
    ROOM_SEED.map((r) =>
      prisma.room.create({
        data: {
          stationId: station.id,
          name: r.name,
          sortOrder: r.sortOrder,
          description: r.description,
          stateJson: JSON.stringify(
            ROOM_STATE_SEED[r.name as RoomName] ?? {},
          ),
        },
      }),
    ),
  );

  const roomByName = new Map(rooms.map((x) => [x.name, x] as const));

  const agents = await Promise.all(
    AGENT_SEED.map((a) => {
      const room = roomByName.get(a.roomName);
      if (!room) throw new Error(`Room not found: ${a.roomName}`);
      return prisma.agent.create({
        data: {
          stationId: station.id,
          displayName: a.displayName,
          role: a.role,
          currentRoomId: room.id,
          activityStatus: a.activityStatus,
          stateJson: JSON.stringify({ energy: 0.85, focus: a.role === AgentRole.SLACKER ? 0.3 : 0.75 }),
        },
      });
    }),
  );

  const agentByName = new Map(agents.map((x) => [x.displayName, x] as const));

  for (const seed of AGENT_SEED) {
    const agent = agentByName.get(seed.displayName);
    if (!agent) continue;
    await prisma.agentMemory.create({
      data: {
        agentId: agent.id,
        body: seed.memory,
        salience: 1,
      },
    });
  }

  const hydro = roomByName.get('Hydroponics Garden')!;
  const med = roomByName.get('Med Bay')!;
  const lounge = roomByName.get('Lounge / Rec Room')!;

  await prisma.simulationState.create({
    data: {
      stationId: station.id,
      tickCount: 0,
      simTime: 0,
      isPaused: false,
      tickIntervalMs: 1000,
    },
  });

  const resourceRows = [
    { resourceKey: 'grid_power', value: 92, unit: '%', roomId: null as string | null },
    { resourceKey: 'oxygen_reserve', value: 88, unit: '%', roomId: null },
    { resourceKey: 'biomass_yield', value: 64, unit: 'index', roomId: hydro.id },
    { resourceKey: 'med_supplies', value: 72, unit: '%', roomId: med.id },
    { resourceKey: 'crew_morale', value: 58, unit: 'index', roomId: lounge.id },
  ];

  for (const r of resourceRows) {
    await prisma.resourceState.create({
      data: {
        stationId: station.id,
        roomId: r.roomId,
        resourceKey: r.resourceKey,
        value: r.value,
        unit: r.unit,
      },
    });
  }

  await prisma.task.createMany({
    data: [
      {
        stationId: station.id,
        title: 'Flush hydroponics manifold',
        description: 'Scheduled purge to prevent biofilm.',
        status: 'TODO',
        priority: 2,
        assigneeId: agentByName.get('Sumaya')!.id,
        targetRoomId: hydro.id,
      },
      {
        stationId: station.id,
        title: 'Rotate rack C nutrients',
        description: 'Garden ops — log EC before/after.',
        status: 'TODO',
        priority: 1,
        assigneeId: agentByName.get('Sumaya')!.id,
        targetRoomId: hydro.id,
      },
      {
        stationId: station.id,
        title: 'Patch actuator on airlock B',
        description: 'Lilhade — stiffness in outer seal.',
        status: 'IN_PROGRESS',
        priority: 3,
        assigneeId: agentByName.get('Lilhade')!.id,
        targetRoomId: roomByName.get('Workshop / Science Lab')!.id,
      },
      {
        stationId: station.id,
        title: 'Tune spectrometer baseline',
        description: 'Lab calibration window.',
        status: 'TODO',
        priority: 2,
        assigneeId: agentByName.get('Lilhade')!.id,
        targetRoomId: roomByName.get('Workshop / Science Lab')!.id,
      },
      {
        stationId: station.id,
        title: 'Triage drill — synthetic scenario',
        description: 'Med Bay readiness checklist.',
        status: 'TODO',
        priority: 2,
        assigneeId: agentByName.get('Minx')!.id,
        targetRoomId: med.id,
      },
      {
        stationId: station.id,
        title: 'Restock isolator consumables',
        description: 'Quarantine kit parity.',
        status: 'IN_PROGRESS',
        priority: 2,
        assigneeId: agentByName.get('Minx')!.id,
        targetRoomId: med.id,
      },
      {
        stationId: station.id,
        title: 'Sanitize overflow bay',
        description: 'Post-spill follow-up.',
        status: 'TODO',
        priority: 1,
        assigneeId: agentByName.get('Minx')!.id,
        targetRoomId: med.id,
      },
      {
        stationId: station.id,
        title: 'File “official” snack inventory',
        description: 'Low priority — someone should maybe do it.',
        status: 'TODO',
        priority: 0,
        assigneeId: agentByName.get('Teeze')!.id,
        targetRoomId: lounge.id,
      },
      {
        stationId: station.id,
        title: 'Wipe café tables (again)',
        description: 'Lounge housekeeping nudge.',
        status: 'TODO',
        priority: 1,
        assigneeId: agentByName.get('Teeze')!.id,
        targetRoomId: lounge.id,
      },
    ],
  });

  const inc = await prisma.incident.create({
    data: {
      stationId: station.id,
      title: 'Minor CO₂ swing in loop 2',
      description: 'Within tolerance but worth watching overnight.',
      status: 'OPEN',
      roomId: hydro.id,
    },
  });

  await createStationEventLog(prisma, {
    stationId: station.id,
    kind: EventKind.SYSTEM,
    message: 'World bootstrap complete — station online.',
    payload: { stationId: station.id, rooms: rooms.length, agents: agents.length },
    incidentId: inc.id,
  });
}

export async function resetWorld(prisma: PrismaClient) {
  await prisma.$transaction(async (tx) => {
    await clearWorld(tx);
    await bootstrapWorld(tx);
  });
}
