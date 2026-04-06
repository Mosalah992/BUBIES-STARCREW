import type {
  HydroponicsState,
  MedBayState,
  WorkshopState,
  LoungeState,
  RoomName,
} from '@bubies/shared';
import { clamp, drift, round, chancePerSecond } from './math.js';

export type RoomTickResult = {
  state: Record<string, number>;
  events: string[];
};

// ─── Hydroponics Garden ──────────────────────────────────────────────

function tickHydroponics(s: HydroponicsState, dt: number): RoomTickResult {
  const events: string[] = [];
  const prev = { ...s };

  s.moisture = clamp(round(drift(s.moisture, 50, 0.02, dt, 1.5)), 0, 100);
  s.nutrientLevel = clamp(round(s.nutrientLevel - 0.3 * dt + (Math.random() - 0.6) * dt), 0, 100);

  const moisturePenalty = s.moisture < 30 ? 0.4 : s.moisture > 85 ? 0.2 : 0;
  const nutrientBonus = s.nutrientLevel > 50 ? 0.15 : -0.1;
  s.plantHealth = clamp(
    round(s.plantHealth + (nutrientBonus - moisturePenalty) * dt + (Math.random() - 0.5) * 0.5 * dt),
    0,
    100,
  );

  if (s.plantHealth > 40 && s.moisture > 20) {
    s.growth = clamp(round(s.growth + 0.12 * dt * (s.plantHealth / 100)), 0, 100);
  } else {
    s.growth = clamp(round(s.growth - 0.05 * dt), 0, 100);
  }

  const baseAnomaly = 0.005 + (100 - s.plantHealth) * 0.0002;
  s.anomalyRisk = clamp(round(drift(s.anomalyRisk, baseAnomaly * 100, 0.08, dt, 0.8)), 0, 100);

  if (s.moisture < 20 && prev.moisture >= 20) {
    events.push('Hydroponics moisture critically low — plants dehydrating.');
  }
  if (s.plantHealth < 30 && prev.plantHealth >= 30) {
    events.push('Plant health dropping into danger zone.');
  }
  if (s.growth >= 100 && prev.growth < 100) {
    events.push('Hydroponics growth cycle complete — harvest ready.');
  }
  if (s.nutrientLevel < 15 && prev.nutrientLevel >= 15) {
    events.push('Nutrient reserves running low in hydroponics.');
  }

  return { state: s as unknown as Record<string, number>, events };
}

// ─── Med Bay ─────────────────────────────────────────────────────────

function tickMedBay(s: MedBayState, dt: number): RoomTickResult {
  const events: string[] = [];
  const prev = { ...s };

  s.supplyLevel = clamp(round(s.supplyLevel - 0.15 * dt - s.patientQueue * 0.1 * dt), 0, 100);
  s.sanitation = clamp(round(drift(s.sanitation, 85, 0.03, dt, 0.6) - s.patientQueue * 0.08 * dt), 0, 100);

  if (chancePerSecond(0.008, dt)) {
    s.patientQueue = Math.min(s.patientQueue + 1, 8);
    events.push(`New patient arrived — queue is now ${s.patientQueue}.`);
  }

  if (s.patientQueue > 0 && s.supplyLevel > 5 && chancePerSecond(0.04, dt)) {
    s.patientQueue = Math.max(0, s.patientQueue - 1);
    s.supplyLevel = clamp(round(s.supplyLevel - 3), 0, 100);
    events.push(`Patient treated. Queue: ${s.patientQueue}. Supplies: ${round(s.supplyLevel)}%.`);
  }

  s.treatmentUrgency = clamp(
    round(s.patientQueue > 3 ? s.treatmentUrgency + 1.5 * dt : drift(s.treatmentUrgency, 10, 0.05, dt, 0.5)),
    0,
    100,
  );

  if (s.supplyLevel < 20 && prev.supplyLevel >= 20) {
    events.push('Med Bay supplies critically low.');
  }
  if (s.sanitation < 40 && prev.sanitation >= 40) {
    events.push('Med Bay sanitation dropping — contamination risk.');
  }

  return { state: s as unknown as Record<string, number>, events };
}

// ─── Workshop / Science Lab ──────────────────────────────────────────

function tickWorkshop(s: WorkshopState, dt: number): RoomTickResult {
  const events: string[] = [];
  const prev = { ...s };

  s.machineCondition = clamp(round(s.machineCondition - 0.08 * dt + (Math.random() - 0.55) * 0.4 * dt), 0, 100);
  s.experimentStability = clamp(
    round(drift(s.experimentStability, 65, 0.04, dt, 1.2)),
    0,
    100,
  );

  const loadFactor = s.experimentStability < 40 ? 1.3 : 1.0;
  s.powerUsage = clamp(
    round(drift(s.powerUsage, 50 * loadFactor, 0.06, dt, 1.0)),
    0,
    100,
  );

  s.partStock = clamp(round(s.partStock - 0.1 * dt + (Math.random() - 0.6) * 0.3 * dt), 0, 100);

  if (s.machineCondition < 30 && prev.machineCondition >= 30) {
    events.push('Workshop machinery degraded — maintenance overdue.');
  }
  if (s.experimentStability < 25 && prev.experimentStability >= 25) {
    events.push('Experiment destabilizing — risk of reagent spill.');
  }
  if (s.powerUsage > 80 && prev.powerUsage <= 80) {
    events.push('Workshop power draw spiking — grid strain warning.');
  }
  if (s.partStock < 15 && prev.partStock >= 15) {
    events.push('Spare parts inventory dangerously low.');
  }

  return { state: s as unknown as Record<string, number>, events };
}

// ─── Lounge / Rec Room ───────────────────────────────────────────────

function tickLounge(s: LoungeState, dt: number): RoomTickResult {
  const events: string[] = [];
  const prev = { ...s };

  s.messLevel = clamp(round(s.messLevel + 0.25 * dt + (Math.random() - 0.4) * 0.6 * dt), 0, 100);
  s.smokeLevel = clamp(
    round(drift(s.smokeLevel, s.messLevel * 0.3, 0.05, dt, 0.4)),
    0,
    100,
  );

  const messImpact = s.messLevel > 60 ? -0.3 : s.messLevel < 20 ? 0.15 : 0;
  s.moraleDrift = clamp(round(drift(s.moraleDrift, messImpact * 10, 0.04, dt, 0.8)), -50, 50);

  s.distractionFactor = clamp(
    round(drift(s.distractionFactor, 20 + s.messLevel * 0.4, 0.05, dt, 1.0)),
    0,
    100,
  );

  if (s.messLevel > 70 && prev.messLevel <= 70) {
    events.push('Lounge is getting filthy — crew grumbling.');
  }
  if (s.smokeLevel > 40 && prev.smokeLevel <= 40) {
    events.push('Smoke buildup in the lounge — ventilation check needed.');
  }
  if (s.moraleDrift < -20 && prev.moraleDrift >= -20) {
    events.push('Crew morale trending negative.');
  }
  if (s.distractionFactor > 60 && prev.distractionFactor <= 60) {
    events.push('High distraction level in rec room — productivity at risk.');
  }

  return { state: s as unknown as Record<string, number>, events };
}

// ─── Dispatcher ──────────────────────────────────────────────────────

export function tickRoom(
  roomName: string,
  stateJson: string,
  dt: number,
): RoomTickResult {
  const parsed = JSON.parse(stateJson);

  switch (roomName) {
    case 'Hydroponics Garden':
      return tickHydroponics({ ...parsed } as HydroponicsState, dt);
    case 'Med Bay':
      return tickMedBay({ ...parsed } as MedBayState, dt);
    case 'Workshop / Science Lab':
      return tickWorkshop({ ...parsed } as WorkshopState, dt);
    case 'Lounge / Rec Room':
      return tickLounge({ ...parsed } as LoungeState, dt);
    default:
      return { state: parsed, events: [] };
  }
}
