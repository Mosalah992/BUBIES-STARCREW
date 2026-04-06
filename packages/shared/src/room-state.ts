import { z } from 'zod';

// ----- Hydroponics Garden -----

export const hydroponicsStateSchema = z.object({
  moisture: z.number().min(0).max(100),
  plantHealth: z.number().min(0).max(100),
  growth: z.number().min(0).max(100),
  anomalyRisk: z.number().min(0).max(100),
  nutrientLevel: z.number().min(0).max(100),
});

export type HydroponicsState = z.infer<typeof hydroponicsStateSchema>;

export const HYDROPONICS_DEFAULTS: HydroponicsState = {
  moisture: 68,
  plantHealth: 75,
  growth: 40,
  anomalyRisk: 8,
  nutrientLevel: 70,
};

// ----- Med Bay -----

export const medBayStateSchema = z.object({
  patientQueue: z.number().int().min(0),
  supplyLevel: z.number().min(0).max(100),
  treatmentUrgency: z.number().min(0).max(100),
  sanitation: z.number().min(0).max(100),
});

export type MedBayState = z.infer<typeof medBayStateSchema>;

export const MED_BAY_DEFAULTS: MedBayState = {
  patientQueue: 0,
  supplyLevel: 72,
  treatmentUrgency: 10,
  sanitation: 90,
};

// ----- Workshop / Science Lab -----

export const workshopStateSchema = z.object({
  machineCondition: z.number().min(0).max(100),
  experimentStability: z.number().min(0).max(100),
  powerUsage: z.number().min(0).max(100),
  partStock: z.number().min(0).max(100),
});

export type WorkshopState = z.infer<typeof workshopStateSchema>;

export const WORKSHOP_DEFAULTS: WorkshopState = {
  machineCondition: 82,
  experimentStability: 70,
  powerUsage: 45,
  partStock: 60,
};

// ----- Lounge / Rec Room -----

export const loungeStateSchema = z.object({
  messLevel: z.number().min(0).max(100),
  smokeLevel: z.number().min(0).max(100),
  moraleDrift: z.number().min(-50).max(50),
  distractionFactor: z.number().min(0).max(100),
});

export type LoungeState = z.infer<typeof loungeStateSchema>;

export const LOUNGE_DEFAULTS: LoungeState = {
  messLevel: 15,
  smokeLevel: 5,
  moraleDrift: 0,
  distractionFactor: 20,
};

// ----- Room name literal union -----

export const ROOM_NAMES = [
  'Hydroponics Garden',
  'Med Bay',
  'Workshop / Science Lab',
  'Lounge / Rec Room',
] as const;

export type RoomName = (typeof ROOM_NAMES)[number];

export type RoomStateMap = {
  'Hydroponics Garden': HydroponicsState;
  'Med Bay': MedBayState;
  'Workshop / Science Lab': WorkshopState;
  'Lounge / Rec Room': LoungeState;
};

export function defaultsForRoom(name: RoomName): RoomStateMap[RoomName] {
  switch (name) {
    case 'Hydroponics Garden':
      return { ...HYDROPONICS_DEFAULTS };
    case 'Med Bay':
      return { ...MED_BAY_DEFAULTS };
    case 'Workshop / Science Lab':
      return { ...WORKSHOP_DEFAULTS };
    case 'Lounge / Rec Room':
      return { ...LOUNGE_DEFAULTS };
  }
}

// ----- Tick result DTO -----

export const tickResultSchema = z.object({
  tickCount: z.number(),
  simTime: z.number(),
  isPaused: z.boolean(),
  roomChanges: z.array(
    z.object({
      roomId: z.string(),
      roomName: z.string(),
      before: z.record(z.number()),
      after: z.record(z.number()),
      deltas: z.record(z.number()),
    }),
  ),
  newEvents: z.array(z.string()),
  newIncidents: z.array(z.string()),
});

export type TickResult = z.infer<typeof tickResultSchema>;

export const SIM_ROUTES = {
  tick: '/simulation/tick',
  pause: '/simulation/pause',
  resume: '/simulation/resume',
  speed: '/simulation/speed',
} as const;
