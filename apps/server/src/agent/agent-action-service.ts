import { createHash } from 'node:crypto';
import { EventKind, type ActionOutcome, type PrismaClient } from '@prisma/client';
import {
  COMPLETES_ACTIVE_TASK,
  type AgentAction,
  type AgentDecision,
  type AgentRunExecution,
} from '@bubies/shared';
import { clamp } from '../engine/math.js';
import { getRealtimeHub } from '../realtime/hub.js';
import { createStationEventLog } from '../world/event-log-notify.js';
import type { TaskScheduler } from './task-scheduler.js';
import { resolveEffectHandler } from './action-handlers/index.js';
import type { RoomEffectHandlerResult } from './action-handlers/types.js';
import {
  findMentionedCrewmate,
  formatAgentActionLine,
  formatAgentCooldownLine,
  type PeerAgent,
} from './agent-narration.js';

type AgentHudState = {
  energy?: number;
  focus?: number;
  actionCooldowns?: Record<string, number>;
  lastActionKey?: string;
  lastActionOutcome?: string;
  lastSummary?: string;
  lastActionAt?: string;
};

const COOLDOWN_SIM: Partial<Record<AgentAction, number>> = {
  water_plants: 12,
  harvest_crop: 20,
  investigate_blight: 18,
  treat_patient: 10,
  quarantine_case: 25,
  repair_system: 16,
  run_experiment: 14,
  stabilize_power: 15,
  smoke: 6,
  nap: 10,
  play_arcade: 8,
  accidentally_discover: 20,
  ignore_task: 8,
};

const DEFAULT_COOLDOWN = 6;

function parseHud(json: string): AgentHudState {
  try {
    const o = JSON.parse(json) as AgentHudState;
    return typeof o === 'object' && o ? o : {};
  } catch {
    return {};
  }
}

function serializeHud(h: AgentHudState): string {
  return JSON.stringify(h);
}

function makeRng(seed: string): () => number {
  let n = 0;
  const buf = createHash('sha256').update(seed).digest();
  for (let i = 0; i < 8; i++) n = (n * 256 + buf[i]) >>> 0;
  return () => {
    n = (Math.imul(9301, n) + 49297) % 233280;
    return n / 233280;
  };
}

function mergeRoomDelta(
  roomName: string,
  base: Record<string, number>,
  delta?: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = { ...base };
  for (const [k, dv] of Object.entries(delta ?? {})) {
    if (typeof dv !== 'number' || Number.isNaN(dv)) continue;
    merged[k] = (merged[k] ?? 0) + dv;
  }
  return clampRoomState(roomName, merged);
}

function clampRoomState(roomName: string, s: Record<string, number>): Record<string, number> {
  if (roomName === 'Hydroponics Garden') {
    return {
      moisture: clamp(s.moisture ?? 0, 0, 100),
      plantHealth: clamp(s.plantHealth ?? 0, 0, 100),
      growth: clamp(s.growth ?? 0, 0, 100),
      anomalyRisk: clamp(s.anomalyRisk ?? 0, 0, 100),
      nutrientLevel: clamp(s.nutrientLevel ?? 0, 0, 100),
    };
  }
  if (roomName === 'Med Bay') {
    return {
      patientQueue: clamp(Math.round(s.patientQueue ?? 0), 0, 99),
      supplyLevel: clamp(s.supplyLevel ?? 0, 0, 100),
      treatmentUrgency: clamp(s.treatmentUrgency ?? 0, 0, 100),
      sanitation: clamp(s.sanitation ?? 0, 0, 100),
    };
  }
  if (roomName === 'Workshop / Science Lab') {
    return {
      machineCondition: clamp(s.machineCondition ?? 0, 0, 100),
      experimentStability: clamp(s.experimentStability ?? 0, 0, 100),
      powerUsage: clamp(s.powerUsage ?? 0, 0, 100),
      partStock: clamp(s.partStock ?? 0, 0, 100),
    };
  }
  if (roomName === 'Lounge / Rec Room') {
    return {
      messLevel: clamp(s.messLevel ?? 0, 0, 100),
      smokeLevel: clamp(s.smokeLevel ?? 0, 0, 100),
      moraleDrift: clamp(s.moraleDrift ?? 0, -50, 50),
      distractionFactor: clamp(s.distractionFactor ?? 0, 0, 100),
    };
  }
  return s;
}

export function createAgentActionService(
  prisma: PrismaClient,
  scheduler: TaskScheduler,
) {
  async function bumpResource(
    stationId: string,
    resourceKey: string,
    roomId: string | null,
    delta: number,
  ) {
    const existing = await prisma.resourceState.findFirst({
      where: { stationId, roomId, resourceKey },
    });
    const cur = existing?.value ?? 50;
    const next = clamp(cur + delta, 0, 100);
    if (existing) {
      await prisma.resourceState.update({
        where: { id: existing.id },
        data: { value: next },
      });
    } else {
      await prisma.resourceState.create({
        data: {
          stationId,
          roomId,
          resourceKey,
          value: next,
          unit: '',
        },
      });
    }
  }

  async function reconcileTasks(input: {
    stationId: string;
    agentId: string;
    role: string;
    action: AgentAction;
    outcome: ActionOutcome;
    roll: () => number;
    roomId: string | null;
  }): Promise<{ taskId?: string; taskNewStatus?: string; updated: boolean }> {
    const { stationId, agentId, role, action, outcome, roll, roomId } = input;
    if (role === 'SLACKER') return { updated: false };

    const completes = COMPLETES_ACTIVE_TASK[action];
    const active = await scheduler.getActive(stationId, agentId);
    if (!active) return { updated: false };

    if (outcome === 'SUCCESS' && completes) {
      const done = await scheduler.completeActive(stationId, agentId, `Completed via ${action}`);
      if (done) {
        await scheduler.logTaskEvent({
          stationId,
          message: `Task "${done.title}" completed (${action}).`,
          payload: { action, outcome },
          agentId,
          roomId,
          taskId: done.id,
        });
        return { taskId: done.id, taskNewStatus: 'DONE', updated: true };
      }
    }

    if (outcome === 'FAIL' && completes && roll() < 0.35) {
      const failed = await scheduler.failActive(
        stationId,
        agentId,
        `Action ${action} failed hard enough to crater the active task.`,
      );
      if (failed) {
        await scheduler.logTaskEvent({
          stationId,
          message: `Task "${failed.title}" marked FAILED after ${action}.`,
          payload: { action, outcome },
          agentId,
          roomId,
          taskId: failed.id,
        });
        return { taskId: failed.id, taskNewStatus: 'FAILED', updated: true };
      }
    }

    if (outcome === 'PARTIAL' && completes && roll() < 0.22) {
      const done = await scheduler.completeActive(
        stationId,
        agentId,
        `Partial win — closed as good enough (${action}).`,
      );
      if (done) {
        await scheduler.logTaskEvent({
          stationId,
          message: `Task "${done.title}" closed after partial success (${action}).`,
          payload: { action, outcome },
          agentId,
          roomId,
          taskId: done.id,
        });
        return { taskId: done.id, taskNewStatus: 'DONE', updated: true };
      }
    }

    return { updated: false };
  }

  async function executeValidatedDecision(input: {
    stationId: string;
    agent: {
      id: string;
      displayName: string;
      role: string;
      currentRoomId: string | null;
      currentRoom: { id: string; name: string; stateJson: string } | null;
      stateJson: string;
    };
    decision: AgentDecision;
    simTime: number;
    tickCount: number;
    peerAgents: PeerAgent[];
  }): Promise<{
    execution: AgentRunExecution;
    newActivityStatus: string;
    memoryAdded: boolean;
    eventLogged: boolean;
  }> {
    const roll = makeRng(`${input.agent.id}:${input.decision.action}:${Math.floor(input.simTime)}`);
    const hud = parseHud(input.agent.stateJson);
    const cooldownKey = input.decision.action;
    const until = hud.actionCooldowns?.[cooldownKey];
    if (until !== undefined && input.simTime < until) {
      const execution: AgentRunExecution = {
        outcome: 'PARTIAL',
        summary: `Action ${cooldownKey} is cooling down (ready at sim ${until.toFixed(1)}).`,
        taskUpdated: false,
        cooldownUntilSim: until,
        roomStateChanged: false,
        onCooldownSkipped: true,
      };
      const speech = input.decision.speech.trim();
      const mentioned = speech
        ? findMentionedCrewmate(
            speech,
            input.agent.displayName,
            input.peerAgents,
          )
        : null;
      await createStationEventLog(prisma, {
        stationId: input.stationId,
        kind: EventKind.AGENT,
        message: formatAgentCooldownLine({
          displayName: input.agent.displayName,
          role: input.agent.role,
          action: cooldownKey,
          until,
        }),
        payload: {
          phase: 'cooldown',
          action: cooldownKey,
          until,
          decision: input.decision,
        },
        agentId: input.agent.id,
        roomId: input.agent.currentRoomId,
      });
      await prisma.agentSpeechLog.create({
        data: {
          stationId: input.stationId,
          agentId: input.agent.id,
          speech,
          reason: input.decision.reason.slice(0, 400),
          actionKey: cooldownKey,
          outcome: 'COOLDOWN',
          tickCount: input.tickCount,
          chatterTargetName: mentioned?.displayName ?? null,
        },
      });
      if (speech) {
        await createStationEventLog(prisma, {
          stationId: input.stationId,
          kind: EventKind.AGENT,
          message: mentioned
            ? `Chatter · ${input.agent.displayName} → ${mentioned.displayName}: "${speech}"`
            : `Says · ${input.agent.displayName}: "${speech}"`,
          payload: {
            phase: 'voice',
            chatter: !!mentioned,
            decision: input.decision,
          },
          agentId: input.agent.id,
          roomId: input.agent.currentRoomId,
        });
      }
      return {
        execution,
        newActivityStatus: 'waiting out cooldown',
        memoryAdded: false,
        eventLogged: true,
      };
    }

    await scheduler.ensureActiveTask(input.stationId, input.agent.id);

    const roomName = input.agent.currentRoom?.name ?? null;
    const roomState = roomName
      ? (() => {
          try {
            return JSON.parse(input.agent.currentRoom?.stateJson ?? '{}') as Record<string, number>;
          } catch {
            return {};
          }
        })()
      : {};

    const handler = resolveEffectHandler(input.decision.action);
    const effect: RoomEffectHandlerResult = await handler({
      prisma,
      stationId: input.stationId,
      simTime: input.simTime,
      agent: {
        id: input.agent.id,
        displayName: input.agent.displayName,
        role: input.agent.role,
        currentRoomId: input.agent.currentRoomId,
        currentRoomName: roomName,
      },
      roomState,
      decision: input.decision,
      roll,
    });

    let roomStateChanged = false;
    if (input.agent.currentRoom && roomName && effect.roomDelta && Object.keys(effect.roomDelta).length > 0) {
      const next = mergeRoomDelta(roomName, roomState, effect.roomDelta);
      const nextJson = JSON.stringify(next);
      await prisma.room.update({
        where: { id: input.agent.currentRoom.id },
        data: { stateJson: nextJson },
      });
      roomStateChanged = true;
      getRealtimeHub()?.emitRoomUpdated({
        roomId: input.agent.currentRoom.id,
        name: roomName,
        changedKeys: Object.keys(effect.roomDelta),
        stateJson: nextJson,
      });
    }

    for (const rd of effect.resourceDeltas ?? []) {
      await bumpResource(input.stationId, rd.resourceKey, rd.roomId, rd.delta);
    }

    const cd = COOLDOWN_SIM[cooldownKey] ?? DEFAULT_COOLDOWN;
    const nextHud: AgentHudState = {
      ...hud,
      actionCooldowns: {
        ...(hud.actionCooldowns ?? {}),
        [cooldownKey]: input.simTime + cd,
      },
      lastActionKey: input.decision.action,
      lastActionOutcome: effect.outcome,
      lastSummary: effect.summary,
      lastActionAt: new Date().toISOString(),
      energy: clamp((hud.energy ?? 0.85) + (effect.outcome === 'SUCCESS' ? 0.01 : effect.outcome === 'FAIL' ? -0.02 : 0), 0.2, 1),
    };

    await prisma.agent.update({
      where: { id: input.agent.id },
      data: {
        activityStatus: effect.activityStatus,
        stateJson: serializeHud(nextHud),
      },
    });
    getRealtimeHub()?.emitAgentUpdated({
      agentId: input.agent.id,
      displayName: input.agent.displayName,
      activityStatus: effect.activityStatus,
      stateJson: serializeHud(nextHud),
      currentRoomId: input.agent.currentRoomId,
    });

    if (input.agent.role === 'SLACKER' && input.decision.action === 'ignore_task' && effect.outcome !== 'FAIL') {
      const victim = await scheduler.sabotageForeignTodo(input.stationId, input.agent.id);
      if (victim) {
        await scheduler.logTaskEvent({
          stationId: input.stationId,
          message: `Task "${victim.title}" cancelled by ambient Teeze energies.`,
          payload: { cause: 'ignore_task' },
          agentId: input.agent.id,
          roomId: input.agent.currentRoomId,
          taskId: victim.id,
        });
      }
    }

    const taskRec = await reconcileTasks({
      stationId: input.stationId,
      agentId: input.agent.id,
      role: input.agent.role,
      action: input.decision.action,
      outcome: effect.outcome,
      roll,
      roomId: input.agent.currentRoomId,
    });

    const hist = await prisma.agentActionHistory.create({
      data: {
        stationId: input.stationId,
        agentId: input.agent.id,
        roomId: input.agent.currentRoomId,
        actionKey: input.decision.action,
        outcome: effect.outcome,
        summary: effect.summary,
        target: input.decision.target,
        payload: JSON.stringify({
          reason: input.decision.reason,
          speech: input.decision.speech,
          priority: input.decision.priority,
          roomStateChanged,
          task: taskRec,
        }),
      },
    });

    let memoryAdded = false;
    const memoryLine =
      effect.memoryBody ??
      `[${input.decision.action}] ${effect.summary}${input.decision.speech ? ` — "${input.decision.speech}"` : ''}`;
    if (memoryLine) {
      await prisma.agentMemory.create({
        data: {
          agentId: input.agent.id,
          body: memoryLine.slice(0, 900),
          salience: input.decision.priority,
        },
      });
      memoryAdded = true;
    }

    const speechTrim = input.decision.speech.trim();
    const mentionedExec = speechTrim
      ? findMentionedCrewmate(
          speechTrim,
          input.agent.displayName,
          input.peerAgents,
        )
      : null;

    await prisma.agentSpeechLog.create({
      data: {
        stationId: input.stationId,
        agentId: input.agent.id,
        speech: speechTrim,
        reason: input.decision.reason.slice(0, 400),
        actionKey: input.decision.action,
        outcome: effect.outcome,
        tickCount: input.tickCount,
        chatterTargetName: mentionedExec?.displayName ?? null,
      },
    });

    await createStationEventLog(prisma, {
      stationId: input.stationId,
      kind: EventKind.AGENT,
      message: formatAgentActionLine({
        displayName: input.agent.displayName,
        role: input.agent.role,
        action: input.decision.action,
        outcome: effect.outcome,
        summary: effect.summary,
      }),
      payload: {
        phase: 'execution',
        action: input.decision.action,
        outcome: effect.outcome,
        target: input.decision.target,
        historyId: hist.id,
        roomStateChanged,
        task: taskRec,
        decision: {
          reason: input.decision.reason,
          speech: input.decision.speech,
          priority: input.decision.priority,
        },
      },
      agentId: input.agent.id,
      roomId: input.agent.currentRoomId,
    });

    if (speechTrim) {
      await createStationEventLog(prisma, {
        stationId: input.stationId,
        kind: EventKind.AGENT,
        message: mentionedExec
          ? `Chatter · ${input.agent.displayName} → ${mentionedExec.displayName}: "${speechTrim}"`
          : `Says · ${input.agent.displayName}: "${speechTrim}"`,
        payload: {
          phase: 'voice',
          chatter: !!mentionedExec,
          decision: {
            reason: input.decision.reason,
            speech: input.decision.speech,
          },
        },
        agentId: input.agent.id,
        roomId: input.agent.currentRoomId,
      });
    }

    const execution: AgentRunExecution = {
      outcome: effect.outcome,
      summary: effect.summary,
      taskUpdated: taskRec.updated,
      taskId: taskRec.taskId,
      taskNewStatus: taskRec.taskNewStatus,
      cooldownUntilSim: nextHud.actionCooldowns?.[cooldownKey],
      roomStateChanged,
      onCooldownSkipped: false,
    };

    return {
      execution,
      newActivityStatus: effect.activityStatus,
      memoryAdded,
      eventLogged: true,
    };
  }

  return { executeValidatedDecision };
}

export type AgentActionService = ReturnType<typeof createAgentActionService>;
