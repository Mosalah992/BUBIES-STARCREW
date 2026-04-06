import { z } from 'zod';
import { eventKindSchema } from './world-api.js';

/** Single SSE/WS endpoint (Server-Sent Events on the server). */
export const REALTIME_ROUTES = {
  stream: '/realtime/stream',
} as const;

const iso = z.string();

/** Slim log line for live feed (no full payload JSON string). */
export const realtimeEventLoggedPayloadSchema = z.object({
  id: z.string(),
  kind: eventKindSchema,
  message: z.string(),
  occurredAt: iso,
  agentId: z.string().nullable(),
  roomId: z.string().nullable(),
  incidentId: z.string().nullable(),
});

export type RealtimeEventLoggedPayload = z.infer<typeof realtimeEventLoggedPayloadSchema>;

export const realtimeSimulationPayloadSchema = z.object({
  tickCount: z.number(),
  simTime: z.number(),
  isPaused: z.boolean(),
  tickIntervalMs: z.number(),
});

export type RealtimeSimulationPayload = z.infer<typeof realtimeSimulationPayloadSchema>;

export const realtimeAgentPayloadSchema = z.object({
  agentId: z.string(),
  displayName: z.string().optional(),
  activityStatus: z.string().optional(),
  stateJson: z.string().optional(),
  currentRoomId: z.string().nullable().optional(),
  autonomyEnabled: z.boolean().optional(),
});

export type RealtimeAgentPayload = z.infer<typeof realtimeAgentPayloadSchema>;

export const realtimeRoomPayloadSchema = z.object({
  roomId: z.string(),
  name: z.string().optional(),
  /** Only keys that changed (optional, for compact UI). */
  changedKeys: z.array(z.string()).optional(),
  /** Serialized room stateJson when available (small per-room blob). */
  stateJson: z.string().optional(),
});

export type RealtimeRoomPayload = z.infer<typeof realtimeRoomPayloadSchema>;

export const realtimeIncidentPayloadSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']),
  roomId: z.string().nullable(),
  openedAt: iso,
});

export type RealtimeIncidentPayload = z.infer<typeof realtimeIncidentPayloadSchema>;

export const realtimeMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('simulation_updated'),
    seq: z.number(),
    ts: iso,
    payload: realtimeSimulationPayloadSchema,
  }),
  z.object({
    type: z.literal('agent_updated'),
    seq: z.number(),
    ts: iso,
    payload: realtimeAgentPayloadSchema,
  }),
  z.object({
    type: z.literal('room_updated'),
    seq: z.number(),
    ts: iso,
    payload: realtimeRoomPayloadSchema,
  }),
  z.object({
    type: z.literal('incident_created'),
    seq: z.number(),
    ts: iso,
    payload: realtimeIncidentPayloadSchema,
  }),
  z.object({
    type: z.literal('event_logged'),
    seq: z.number(),
    ts: iso,
    payload: realtimeEventLoggedPayloadSchema,
  }),
]);

export type RealtimeMessage = z.infer<typeof realtimeMessageSchema>;

export function parseRealtimeMessage(data: unknown): RealtimeMessage | null {
  const r = realtimeMessageSchema.safeParse(data);
  return r.success ? r.data : null;
}
