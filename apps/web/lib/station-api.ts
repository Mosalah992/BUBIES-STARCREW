import {
  WORLD_API_ROUTES,
  SIM_ROUTES,
  AGENT_AI_ROUTES,
} from '@bubies/shared';
import type { AgentDetailDto, StationBundle, SimulationResponse } from '@bubies/shared';
import type { AgentRunResult } from '@bubies/shared';

function apiBase(): string {
  const b =
    typeof process.env.NEXT_PUBLIC_API_URL === 'string'
      ? process.env.NEXT_PUBLIC_API_URL
      : 'http://127.0.0.1:3001';
  return b.replace(/\/$/, '');
}

export function getApiBase(): string {
  return apiBase();
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const t = await res.text();
    let msg = t || res.statusText;
    try {
      const o = JSON.parse(t) as { error?: string };
      if (typeof o?.error === 'string' && o.error) msg = o.error;
    } catch {
      /* keep msg */
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export type OllamaHealthInfo = {
  ok: boolean;
  baseUrl: string;
  models: string[];
  activeModel: string;
  error?: string;
};

export async function fetchStationBundle(base = getApiBase()): Promise<StationBundle> {
  return json(await fetch(`${base}${WORLD_API_ROUTES.station}`));
}

export async function fetchSimulationSnapshot(
  base = getApiBase(),
): Promise<SimulationResponse> {
  return json(await fetch(`${base}${WORLD_API_ROUTES.simulation}`));
}

export async function fetchAgentDetail(
  agentId: string,
  base = getApiBase(),
): Promise<AgentDetailDto> {
  return json(await fetch(`${base}${WORLD_API_ROUTES.agents}/${agentId}`));
}

export async function fetchOllamaHealth(
  base = getApiBase(),
): Promise<OllamaHealthInfo> {
  return json(await fetch(`${base}${AGENT_AI_ROUTES.ollamaHealth}`));
}

export async function postSimulationTick(base = getApiBase()): Promise<unknown> {
  return json(
    await fetch(`${base}${SIM_ROUTES.tick}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }),
  );
}

export async function postSimulationPause(base = getApiBase()): Promise<unknown> {
  return json(
    await fetch(`${base}${SIM_ROUTES.pause}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }),
  );
}

export async function postSimulationResume(base = getApiBase()): Promise<unknown> {
  return json(
    await fetch(`${base}${SIM_ROUTES.resume}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }),
  );
}

export async function postSimulationSpeed(
  tickIntervalMs: number,
  base = getApiBase(),
): Promise<{ ok: true; tickIntervalMs: number; isPaused: boolean }> {
  return json(
    await fetch(`${base}${SIM_ROUTES.speed}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tickIntervalMs }),
    }),
  );
}

export async function postAdminResetWorld(base = getApiBase()): Promise<{
  ok: true;
  station: string;
  bundle: StationBundle;
}> {
  return json(
    await fetch(`${base}${WORLD_API_ROUTES.adminResetWorld}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }),
  );
}

export async function postAdminIncident(
  body: { title: string; description?: string; roomId?: string | null },
  base = getApiBase(),
): Promise<{ ok: true }> {
  return json(
    await fetch(`${base}${WORLD_API_ROUTES.adminIncident}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

export async function postAdminAssignTask(
  body: {
    assigneeId: string;
    title: string;
    description?: string;
    targetRoomId?: string | null;
    priority?: number;
  },
  base = getApiBase(),
): Promise<{ ok: true }> {
  return json(
    await fetch(`${base}${WORLD_API_ROUTES.adminAssignTask}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

export async function postAdminToggleAgentAutonomy(
  body: { agentId: string; autonomyEnabled: boolean },
  base = getApiBase(),
): Promise<{ ok: true; agentId: string; autonomyEnabled: boolean }> {
  return json(
    await fetch(`${base}${WORLD_API_ROUTES.adminToggleAgentAutonomy}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

function longFetch(
  url: string,
  init: RequestInit,
  timeoutMs = 300_000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

export async function postAgentsRunAll(base = getApiBase()): Promise<{
  results: AgentRunResult[];
  totalDurationMs: number;
  errors: Array<{ agentId: string; error: string }>;
}> {
  return json(
    await longFetch(`${base}${AGENT_AI_ROUTES.agentsRunAll}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }),
  );
}

export async function postAgentRun(
  agentId: string,
  base = getApiBase(),
): Promise<AgentRunResult> {
  const path = AGENT_AI_ROUTES.agentRun.replace(':id', agentId);
  return json(
    await longFetch(`${base}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }),
  );
}
