import { z } from 'zod';

/** Product title used in API and clients */
export const GAME_TITLE = 'BUBIES: STARCREW' as const;

export const ROUTES = {
  health: '/health',
} as const;

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  service: z.string(),
  game: z.literal(GAME_TITLE),
  timestamp: z.string(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export function createHealthPayload(): HealthResponse {
  return {
    ok: true,
    service: 'starcrew-server',
    game: GAME_TITLE,
    timestamp: new Date().toISOString(),
  };
}

export * from './world-api.js';
export * from './room-state.js';
export * from './agent-ai.js';
export * from './realtime-events.js';
