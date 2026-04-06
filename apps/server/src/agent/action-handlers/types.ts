import type { PrismaClient } from '@prisma/client';
import type { ActionOutcome } from '@prisma/client';
import type { AgentDecision } from '@bubies/shared';

export type RoomEffectHandlerResult = {
  outcome: ActionOutcome;
  summary: string;
  activityStatus: string;
  memoryBody?: string;
  roomDelta?: Record<string, number>;
  resourceDeltas?: Array<{
    resourceKey: string;
    roomId: string | null;
    /** Added to current value */
    delta: number;
  }>;
};

export type RoomEffectContext = {
  prisma: PrismaClient;
  stationId: string;
  simTime: number;
  agent: {
    id: string;
    displayName: string;
    role: string;
    currentRoomId: string | null;
    currentRoomName: string | null;
  };
  roomState: Record<string, number>;
  decision: AgentDecision;
  roll: () => number;
};

export type RoomEffectHandler = (
  ctx: RoomEffectContext,
) => Promise<RoomEffectHandlerResult>;
