import type {
  Agent,
  AgentActionHistory,
  AgentMemory,
  AgentSpeechLog,
  EventLog,
  Incident,
  ResourceState,
  Room,
  SimulationState,
  Station,
  Task,
} from '@prisma/client';
import type {
  AgentActionHistoryDto,
  AgentDetailDto,
  AgentSummaryDto,
  EventLogDto,
  IncidentDto,
  ResourceStateDto,
  RoomDto,
  SimulationStateDto,
  AgentSpeechLogDto,
  TaskDto,
} from '@bubies/shared';

const iso = (d: Date) => d.toISOString();

export function toAgentSpeechLogDto(r: AgentSpeechLog): AgentSpeechLogDto {
  return {
    id: r.id,
    speech: r.speech,
    reason: r.reason,
    actionKey: r.actionKey,
    outcome: r.outcome,
    tickCount: r.tickCount,
    chatterTargetName: r.chatterTargetName,
    createdAt: iso(r.createdAt),
  };
}

export function toRoomDto(r: Room): RoomDto {
  return {
    id: r.id,
    stationId: r.stationId,
    name: r.name,
    sortOrder: r.sortOrder,
    description: r.description,
    stateJson: r.stateJson,
    createdAt: iso(r.createdAt),
    updatedAt: iso(r.updatedAt),
  };
}

export function toAgentSummaryDto(
  a: Agent,
  roomName: string | null,
): AgentSummaryDto {
  return {
    id: a.id,
    stationId: a.stationId,
    displayName: a.displayName,
    role: a.role,
    currentRoomId: a.currentRoomId,
    currentRoomName: roomName,
    activityStatus: a.activityStatus,
    autonomyEnabled: a.autonomyEnabled,
    stateJson: a.stateJson,
    createdAt: iso(a.createdAt),
    updatedAt: iso(a.updatedAt),
  };
}

export function toAgentDetailDto(
  a: Agent,
  roomName: string | null,
  memories: AgentMemory[],
  speechLogs: AgentSpeechLog[],
): AgentDetailDto {
  return {
    ...toAgentSummaryDto(a, roomName),
    memories: memories.map((m) => ({
      id: m.id,
      body: m.body,
      salience: m.salience,
      createdAt: iso(m.createdAt),
    })),
    recentSpeech: speechLogs.map(toAgentSpeechLogDto),
  };
}

export function toSimulationDto(s: SimulationState): SimulationStateDto {
  return {
    id: s.id,
    stationId: s.stationId,
    tickCount: s.tickCount,
    simTime: s.simTime,
    epochStartedAt: iso(s.epochStartedAt),
    lastTickAt: s.lastTickAt ? iso(s.lastTickAt) : null,
    isPaused: s.isPaused,
    tickIntervalMs: s.tickIntervalMs,
  };
}

export function toEventDto(e: EventLog): EventLogDto {
  return {
    id: e.id,
    stationId: e.stationId,
    occurredAt: iso(e.occurredAt),
    kind: e.kind,
    message: e.message,
    payload: e.payload,
    agentId: e.agentId,
    roomId: e.roomId,
    incidentId: e.incidentId,
  };
}

export function toIncidentDto(i: Incident): IncidentDto {
  return {
    id: i.id,
    stationId: i.stationId,
    title: i.title,
    description: i.description,
    status: i.status,
    roomId: i.roomId,
    openedAt: iso(i.openedAt),
    updatedAt: iso(i.updatedAt),
    resolvedAt: i.resolvedAt ? iso(i.resolvedAt) : null,
  };
}

export function toTaskDto(t: Task): TaskDto {
  return {
    id: t.id,
    stationId: t.stationId,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    assigneeId: t.assigneeId,
    targetRoomId: t.targetRoomId,
    failureReason: t.failureReason ?? null,
    createdAt: iso(t.createdAt),
    updatedAt: iso(t.updatedAt),
    completedAt: t.completedAt ? iso(t.completedAt) : null,
  };
}

export function toResourceDto(r: ResourceState): ResourceStateDto {
  return {
    id: r.id,
    stationId: r.stationId,
    roomId: r.roomId,
    resourceKey: r.resourceKey,
    value: r.value,
    unit: r.unit,
    updatedAt: iso(r.updatedAt),
  };
}

export function toAgentActionHistoryDto(h: AgentActionHistory): AgentActionHistoryDto {
  return {
    id: h.id,
    actionKey: h.actionKey,
    outcome: h.outcome,
    summary: h.summary,
    target: h.target,
    roomId: h.roomId,
    createdAt: iso(h.createdAt),
  };
}

export function toStationMeta(s: Station) {
  return {
    id: s.id,
    name: s.name,
    createdAt: iso(s.createdAt),
    updatedAt: iso(s.updatedAt),
  };
}
