import { z } from 'zod';

/** HTTP route paths for world/simulation API (no host prefix). */
export const WORLD_API_ROUTES = {
  station: '/station',
  rooms: '/rooms',
  roomEffectSummary: '/rooms/:id/effect-summary',
  agents: '/agents',
  events: '/events',
  simulation: '/simulation',
  adminResetWorld: '/admin/reset-world',
  adminIncident: '/admin/incident',
  adminAssignTask: '/admin/assign-task',
  adminToggleAgentAutonomy: '/admin/toggle-agent-autonomy',
} as const;

export const agentRoleSchema = z.enum([
  'GARDENER',
  'DOCTOR',
  'TECHNICIAN',
  'SLACKER',
]);

export const taskStatusSchema = z.enum([
  'TODO',
  'IN_PROGRESS',
  'DONE',
  'FAILED',
  'CANCELLED',
]);

export const incidentStatusSchema = z.enum([
  'OPEN',
  'ACKNOWLEDGED',
  'RESOLVED',
]);

export const eventKindSchema = z.enum([
  'SYSTEM',
  'SIMULATION',
  'AGENT',
  'INCIDENT',
  'TASK',
]);

export type AgentRoleDto = z.infer<typeof agentRoleSchema>;
export type TaskStatusDto = z.infer<typeof taskStatusSchema>;
export type IncidentStatusDto = z.infer<typeof incidentStatusSchema>;
export type EventKindDto = z.infer<typeof eventKindSchema>;

export const roomDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  name: z.string(),
  sortOrder: z.number(),
  description: z.string(),
  stateJson: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const simulationStateDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  tickCount: z.number(),
  simTime: z.number(),
  epochStartedAt: z.string(),
  lastTickAt: z.string().nullable(),
  isPaused: z.boolean(),
  tickIntervalMs: z.number(),
});

export const agentSummaryDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  displayName: z.string(),
  role: agentRoleSchema,
  currentRoomId: z.string().nullable(),
  currentRoomName: z.string().nullable(),
  activityStatus: z.string(),
  autonomyEnabled: z.boolean(),
  stateJson: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const agentSpeechLogDtoSchema = z.object({
  id: z.string(),
  speech: z.string(),
  reason: z.string(),
  actionKey: z.string(),
  outcome: z.string(),
  tickCount: z.number().nullable(),
  chatterTargetName: z.string().nullable(),
  createdAt: z.string(),
});

export type AgentSpeechLogDto = z.infer<typeof agentSpeechLogDtoSchema>;

export const agentDetailDtoSchema = agentSummaryDtoSchema.extend({
  memories: z.array(
    z.object({
      id: z.string(),
      body: z.string(),
      salience: z.number(),
      createdAt: z.string(),
    }),
  ),
  recentSpeech: z.array(agentSpeechLogDtoSchema),
});

export const stationBundleSchema = z.object({
  station: z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
  rooms: z.array(roomDtoSchema),
  agents: z.array(agentSummaryDtoSchema),
  simulation: simulationStateDtoSchema,
  tallies: z.object({
    openIncidents: z.number(),
    tasksActive: z.number(),
    eventCount: z.number().optional(),
  }),
});

export const eventLogDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  occurredAt: z.string(),
  kind: eventKindSchema,
  message: z.string(),
  payload: z.string(),
  agentId: z.string().nullable(),
  roomId: z.string().nullable(),
  incidentId: z.string().nullable(),
});

export const incidentDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  title: z.string(),
  description: z.string(),
  status: incidentStatusSchema,
  roomId: z.string().nullable(),
  openedAt: z.string(),
  updatedAt: z.string(),
  resolvedAt: z.string().nullable(),
});

export const taskDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  title: z.string(),
  description: z.string(),
  status: taskStatusSchema,
  priority: z.number(),
  assigneeId: z.string().nullable(),
  targetRoomId: z.string().nullable(),
  failureReason: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().nullable(),
});

export const roomEffectSummarySchema = z.object({
  roomId: z.string(),
  roomName: z.string(),
  stateSnapshot: z.record(z.number()),
  recentAgentActions: z.array(
    z.object({
      agentName: z.string(),
      actionKey: z.string(),
      outcome: z.enum(['SUCCESS', 'FAIL', 'PARTIAL']),
      summary: z.string(),
      createdAt: z.string(),
    }),
  ),
  narrative: z.string(),
});

export type RoomEffectSummary = z.infer<typeof roomEffectSummarySchema>;

export const resourceStateDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  roomId: z.string().nullable(),
  resourceKey: z.string(),
  value: z.number(),
  unit: z.string(),
  updatedAt: z.string(),
});

export type RoomDto = z.infer<typeof roomDtoSchema>;
export type AgentSummaryDto = z.infer<typeof agentSummaryDtoSchema>;
export type AgentDetailDto = z.infer<typeof agentDetailDtoSchema>;
export type StationBundle = z.infer<typeof stationBundleSchema>;
export type SimulationStateDto = z.infer<typeof simulationStateDtoSchema>;
export type EventLogDto = z.infer<typeof eventLogDtoSchema>;
export type IncidentDto = z.infer<typeof incidentDtoSchema>;
export type TaskDto = z.infer<typeof taskDtoSchema>;
export type ResourceStateDto = z.infer<typeof resourceStateDtoSchema>;

export const eventsListResponseSchema = z.object({
  events: z.array(eventLogDtoSchema),
  nextCursor: z.string().nullable(),
});

export const roomsListResponseSchema = z.object({
  rooms: z.array(roomDtoSchema),
});

export const agentsListResponseSchema = z.object({
  agents: z.array(agentSummaryDtoSchema),
});

export const simulationResponseSchema = z.object({
  simulation: simulationStateDtoSchema,
  resources: z.array(resourceStateDtoSchema),
  tasks: z.array(taskDtoSchema),
  incidents: z.array(incidentDtoSchema),
});

export type EventsListResponse = z.infer<typeof eventsListResponseSchema>;
export type SimulationResponse = z.infer<typeof simulationResponseSchema>;
