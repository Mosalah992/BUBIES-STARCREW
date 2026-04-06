import type { PrismaClient } from '@prisma/client';
import {
  ROLE_ALLOWED_ACTIONS,
  type ActionOutcomeDto,
  type AgentAction,
  type AgentDecision,
  type AgentRunResult,
  type AgentRuntimeDto,
} from '@bubies/shared';
import { requireStationId } from '../world/station-scope.js';
import { toAgentActionHistoryDto, toTaskDto } from '../world/serializers.js';
import type { OllamaClient } from './ollama-client.js';
import type { AgentActionService } from './agent-action-service.js';
import type { TaskScheduler } from './task-scheduler.js';
import { buildSystemPrompt, buildUserPrompt, type PromptContext } from './prompt-builder.js';
import { parseDecision, fallbackDecision } from './decision-parser.js';
import { validateDecision } from './action-validator.js';

type AgentHud = {
  actionCooldowns?: Record<string, number>;
  lastActionKey?: string;
  lastActionOutcome?: string;
  lastSummary?: string;
  lastActionAt?: string;
};

const AUTONOMY_OFF_DECISION: AgentDecision = {
  action: 'ignore_task',
  target: 'station',
  reason: 'Autonomy disabled — operator controls this crewmate.',
  speech: '',
  priority: 0,
};

function parseHud(json: string): AgentHud {
  try {
    const o = JSON.parse(json) as AgentHud;
    return typeof o === 'object' && o ? o : {};
  } catch {
    return {};
  }
}

export function createAgentRuntime(
  prisma: PrismaClient,
  ollama: OllamaClient,
  actions: AgentActionService,
  schedules: TaskScheduler,
) {
  async function getAgentRuntimeInfo(agentId: string): Promise<AgentRuntimeDto | null> {
    const stationId = await requireStationId(prisma);
    const agent = await prisma.agent.findFirst({
      where: { id: agentId, stationId },
      include: {
        currentRoom: { select: { name: true } },
        memories: { orderBy: { createdAt: 'desc' }, take: 10, select: { id: true } },
      },
    });
    if (!agent) return null;

    const recentEventCount = await prisma.eventLog.count({
      where: { stationId, occurredAt: { gte: new Date(Date.now() - 5 * 60 * 1000) } },
    });

    const allowed = ROLE_ALLOWED_ACTIONS[agent.role] ?? [];

    const [queue, active, recentActions] = await Promise.all([
      schedules.listQueue(stationId, agentId),
      schedules.getActive(stationId, agentId),
      prisma.agentActionHistory.findMany({
        where: { stationId, agentId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    const hud = parseHud(agent.stateJson);

    return {
      agentId: agent.id,
      displayName: agent.displayName,
      role: agent.role,
      currentRoom: agent.currentRoom?.name ?? null,
      activityStatus: agent.activityStatus,
      allowedActions: allowed,
      model: ollama.model,
      memoryCount: agent.memories.length,
      recentEvents: recentEventCount,
      taskQueue: queue.map(toTaskDto),
      activeTask: active ? toTaskDto(active) : null,
      recentActions: recentActions.map(toAgentActionHistoryDto),
      activity: {
        lastAction: hud.lastActionKey ?? null,
        lastOutcome: (hud.lastActionOutcome as ActionOutcomeDto | undefined) ?? null,
        lastSummary: hud.lastSummary,
        lastAt: hud.lastActionAt ?? null,
        cooldowns: hud.actionCooldowns ?? {},
      },
    };
  }

  async function runAgent(agentId: string): Promise<AgentRunResult> {
    const start = Date.now();
    const stationId = await requireStationId(prisma);

    const agent = await prisma.agent.findFirst({
      where: { id: agentId, stationId },
      include: {
        currentRoom: true,
        memories: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!agent) throw Object.assign(new Error('Agent not found'), { statusCode: 404 });

    const peerAgents = await prisma.agent.findMany({
      where: { stationId, id: { not: agent.id } },
      select: { id: true, displayName: true },
    });

    if (!agent.autonomyEnabled) {
      return {
        agentId: agent.id,
        displayName: agent.displayName,
        decision: AUTONOMY_OFF_DECISION,
        validated: true,
        fallback: false,
        appliedAction: AUTONOMY_OFF_DECISION.action,
        newActivityStatus: agent.activityStatus,
        eventLogged: false,
        memoryAdded: false,
        execution: {
          outcome: 'PARTIAL',
          summary: 'Skipped — autonomy off',
          taskUpdated: false,
          roomStateChanged: false,
          onCooldownSkipped: false,
        },
        rawLlmOutput: '',
        durationMs: Date.now() - start,
        skipped: true,
        skipReason: 'Autonomy disabled for this agent',
      };
    }

    const sim = await prisma.simulationState.findFirst({ where: { stationId } });
    const simTime = sim?.simTime ?? 0;

    const recentEvents = await prisma.eventLog.findMany({
      where: { stationId, occurredAt: { gte: new Date(Date.now() - 5 * 60 * 1000) } },
      orderBy: { occurredAt: 'desc' },
      take: 8,
    });

    const roomState: Record<string, number> = agent.currentRoom?.stateJson
      ? (() => { try { return JSON.parse(agent.currentRoom.stateJson); } catch { return {}; } })()
      : {};

    const allowed = (ROLE_ALLOWED_ACTIONS[agent.role] ?? []) as AgentAction[];

    const ctx: PromptContext = {
      agentName: agent.displayName,
      role: agent.role,
      activityStatus: agent.activityStatus,
      currentRoom: agent.currentRoom?.name ?? null,
      roomState,
      memories: agent.memories.map((m) => ({
        body: m.body,
        createdAt: m.createdAt.toISOString(),
      })),
      recentEvents: recentEvents.map((e) => ({
        message: e.message,
        kind: e.kind,
        occurredAt: e.occurredAt.toISOString(),
      })),
      allowedActions: allowed,
      simTime,
      tickCount: sim?.tickCount ?? 0,
    };

    const systemPrompt = buildSystemPrompt(agent.displayName);
    const userPrompt = buildUserPrompt(ctx);

    let rawOutput = '';
    let decision = fallbackDecision(agent.role);
    let isFallback = false;
    let wasValidated = true;

    try {
      const response = await ollama.generate(userPrompt, systemPrompt, {
        temperature: 0.7,
        maxTokens: 256,
      });
      rawOutput = response.response;

      const parseResult = parseDecision(rawOutput);
      if (parseResult.ok) {
        const validationResult = validateDecision(parseResult.decision, agent.role);
        if (validationResult.valid) {
          decision = validationResult.decision;
        } else {
          decision = validationResult.corrected;
          wasValidated = false;
        }
      } else {
        decision = fallbackDecision(agent.role);
        isFallback = true;
        wasValidated = false;
      }
    } catch (e) {
      rawOutput = `LLM_ERROR: ${e instanceof Error ? e.message : 'Unknown'}`;
      decision = fallbackDecision(agent.role);
      isFallback = true;
      wasValidated = false;
    }

    const exec = await actions.executeValidatedDecision({
      stationId,
      agent: {
        id: agent.id,
        displayName: agent.displayName,
        role: agent.role,
        currentRoomId: agent.currentRoomId,
        currentRoom: agent.currentRoom
          ? {
              id: agent.currentRoom.id,
              name: agent.currentRoom.name,
              stateJson: agent.currentRoom.stateJson,
            }
          : null,
        stateJson: agent.stateJson,
      },
      decision,
      simTime,
      tickCount: sim?.tickCount ?? 0,
      peerAgents,
    });

    return {
      agentId: agent.id,
      displayName: agent.displayName,
      decision,
      validated: wasValidated,
      fallback: isFallback,
      appliedAction: decision.action,
      newActivityStatus: exec.newActivityStatus,
      eventLogged: exec.eventLogged,
      memoryAdded: exec.memoryAdded,
      execution: exec.execution,
      rawLlmOutput: rawOutput.slice(0, 2000),
      durationMs: Date.now() - start,
    };
  }

  return { getAgentRuntimeInfo, runAgent };
}

export type AgentRuntime = ReturnType<typeof createAgentRuntime>;
