import type { AgentAction } from '@bubies/shared';
import type { RoomEffectContext, RoomEffectHandler } from './types.js';
import { runGardenerEffect } from './gardener-effects.js';
import { runDoctorEffect } from './doctor-effects.js';
import { runTechnicianEffect } from './technician-effects.js';
import { runSlackerEffect } from './slacker-effects.js';

const GARDENER_ACTIONS = new Set<AgentAction>([
  'inspect_plants',
  'water_plants',
  'prune_growth',
  'harvest_crop',
  'investigate_blight',
]);

const DOCTOR_ACTIONS = new Set<AgentAction>([
  'inspect_patient',
  'diagnose_condition',
  'treat_patient',
  'restock_medbay',
  'quarantine_case',
]);

const TECH_ACTIONS = new Set<AgentAction>([
  'inspect_machinery',
  'repair_system',
  'calibrate_sensor',
  'run_experiment',
  'stabilize_power',
]);

const SLACKER_ACTIONS = new Set<AgentAction>([
  'smoke',
  'nap',
  'play_arcade',
  'wander',
  'ignore_task',
  'accidentally_discover',
]);

export function resolveEffectHandler(action: AgentAction): RoomEffectHandler {
  if (GARDENER_ACTIONS.has(action)) return runGardenerEffect;
  if (DOCTOR_ACTIONS.has(action)) return runDoctorEffect;
  if (TECH_ACTIONS.has(action)) return runTechnicianEffect;
  if (SLACKER_ACTIONS.has(action)) return runSlackerEffect;
  return async () => ({
    outcome: 'PARTIAL',
    summary: 'Unknown action — no effect wired.',
    activityStatus: 'idle',
  });
}

export type { RoomEffectContext, RoomEffectHandlerResult } from './types.js';
