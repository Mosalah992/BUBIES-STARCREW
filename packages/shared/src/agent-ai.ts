import { z } from 'zod';
import { taskDtoSchema } from './world-api.js';

export const AGENT_AI_ROUTES = {
  ollamaHealth: '/ollama/health',
  agentRuntime: '/agents/:id/runtime',
  agentRun: '/agents/:id/run',
  agentsRunAll: '/agents/run-all',
} as const;

export const actionOutcomeSchema = z.enum(['SUCCESS', 'FAIL', 'PARTIAL']);
export type ActionOutcomeDto = z.infer<typeof actionOutcomeSchema>;

export const agentActionSchema = z.enum([
  'inspect_plants',
  'water_plants',
  'prune_growth',
  'harvest_crop',
  'investigate_blight',
  'inspect_patient',
  'diagnose_condition',
  'treat_patient',
  'restock_medbay',
  'quarantine_case',
  'inspect_machinery',
  'repair_system',
  'calibrate_sensor',
  'run_experiment',
  'stabilize_power',
  'smoke',
  'nap',
  'play_arcade',
  'wander',
  'ignore_task',
  'accidentally_discover',
]);

export type AgentAction = z.infer<typeof agentActionSchema>;

export const agentDecisionSchema = z.object({
  action: agentActionSchema,
  target: z.string(),
  reason: z.string(),
  speech: z.string(),
  priority: z.number().int().min(0).max(10),
});

export type AgentDecision = z.infer<typeof agentDecisionSchema>;

export const ROLE_ALLOWED_ACTIONS: Record<string, AgentAction[]> = {
  GARDENER: [
    'inspect_plants',
    'water_plants',
    'prune_growth',
    'harvest_crop',
    'investigate_blight',
  ],
  DOCTOR: [
    'inspect_patient',
    'diagnose_condition',
    'treat_patient',
    'restock_medbay',
    'quarantine_case',
  ],
  TECHNICIAN: [
    'inspect_machinery',
    'repair_system',
    'calibrate_sensor',
    'run_experiment',
    'stabilize_power',
  ],
  SLACKER: [
    'smoke',
    'nap',
    'play_arcade',
    'wander',
    'ignore_task',
    'accidentally_discover',
  ],
};

/** Actions that can mark an IN_PROGRESS assignee task DONE on SUCCESS. */
export const COMPLETES_ACTIVE_TASK: Partial<Record<AgentAction, true>> = {
  harvest_crop: true,
  investigate_blight: true,
  treat_patient: true,
  quarantine_case: true,
  repair_system: true,
  stabilize_power: true,
};

export const agentActionHistoryDtoSchema = z.object({
  id: z.string(),
  actionKey: z.string(),
  outcome: actionOutcomeSchema,
  summary: z.string(),
  target: z.string(),
  roomId: z.string().nullable(),
  createdAt: z.string(),
});

export type AgentActionHistoryDto = z.infer<typeof agentActionHistoryDtoSchema>;

export const agentActivityStateSchema = z.object({
  lastAction: z.string().nullable(),
  lastOutcome: actionOutcomeSchema.nullable(),
  lastSummary: z.string().optional(),
  lastAt: z.string().nullable(),
  cooldowns: z.record(z.number()),
});

export type AgentActivityStateDto = z.infer<typeof agentActivityStateSchema>;

export const agentRuntimeDtoSchema = z.object({
  agentId: z.string(),
  displayName: z.string(),
  role: z.string(),
  currentRoom: z.string().nullable(),
  activityStatus: z.string(),
  allowedActions: z.array(agentActionSchema),
  model: z.string(),
  memoryCount: z.number(),
  recentEvents: z.number(),
  taskQueue: z.array(taskDtoSchema),
  activeTask: taskDtoSchema.nullable(),
  recentActions: z.array(agentActionHistoryDtoSchema),
  activity: agentActivityStateSchema,
});

export type AgentRuntimeDto = z.infer<typeof agentRuntimeDtoSchema>;

export const agentRunExecutionSchema = z.object({
  outcome: actionOutcomeSchema,
  summary: z.string(),
  taskUpdated: z.boolean(),
  taskId: z.string().optional(),
  taskNewStatus: z.string().optional(),
  cooldownUntilSim: z.number().optional(),
  roomStateChanged: z.boolean(),
  onCooldownSkipped: z.boolean(),
});

export type AgentRunExecution = z.infer<typeof agentRunExecutionSchema>;

export const agentRunResultSchema = z.object({
  agentId: z.string(),
  displayName: z.string(),
  decision: agentDecisionSchema,
  validated: z.boolean(),
  fallback: z.boolean(),
  appliedAction: z.string(),
  newActivityStatus: z.string(),
  eventLogged: z.boolean(),
  memoryAdded: z.boolean(),
  execution: agentRunExecutionSchema,
  rawLlmOutput: z.string().optional(),
  durationMs: z.number(),
  /** Set when the operator disabled autonomy — no LLM or world action ran. */
  skipped: z.boolean().optional(),
  skipReason: z.string().optional(),
});

export type AgentRunResult = z.infer<typeof agentRunResultSchema>;
