import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AgentAction } from '@bubies/shared';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const promptCache = new Map<string, string>();

function loadPromptFile(name: string): string {
  const cached = promptCache.get(name);
  if (cached) return cached;
  const filePath = resolve(__dirname, 'prompts', `${name}.txt`);
  const text = readFileSync(filePath, 'utf-8');
  promptCache.set(name, text);
  return text;
}

export type PromptContext = {
  agentName: string;
  role: string;
  activityStatus: string;
  currentRoom: string | null;
  roomState: Record<string, number>;
  memories: Array<{ body: string; createdAt: string }>;
  recentEvents: Array<{ message: string; kind: string; occurredAt: string }>;
  allowedActions: AgentAction[];
  simTime: number;
  tickCount: number;
};

const JSON_CONTRACT = `STRICT JSON CONTRACT (single object, nothing else):
- "action": MUST be exactly one ID from the allowed list. This is world intent — it drives what actually happens.
- "target": short string — what is acted on in the sim.
- "reason": 1–2 sentences, plain and mechanical — why this action fits the situation (not flavor dialogue).
- "priority": integer 0–10.
- "speech": OPTIONAL. In-character spoken line ONLY (max ~140 chars). Pure flavor — must NOT contradict or replace "action". Use your crew voice; address others by name when it fits. Empty string if silent.

Respond with ONLY: {"action":"<allowed id>","target":"<...>","reason":"<...>","speech":"<... or \"\">","priority":<0-10>}`;

export function buildUserPrompt(ctx: PromptContext): string {
  const statePairs = Object.entries(ctx.roomState).map(([k, v]) => `${k}=${v}`).join(' ');
  const room = ctx.currentRoom ?? 'Unknown';

  const parts: string[] = [
    `Tick ${ctx.tickCount}. Room: ${room}. Status: ${ctx.activityStatus}.`,
    statePairs ? `State: ${statePairs}.` : '',
  ];

  if (ctx.memories.length > 0) {
    parts.push(`Memory: ${ctx.memories.slice(0, 5).map((m) => m.body).join('; ')}`);
  }

  if (ctx.recentEvents.length > 0) {
    parts.push(`Events: ${ctx.recentEvents.slice(0, 5).map((e) => e.message).join('; ')}`);
  }

  parts.push(`Actions: ${ctx.allowedActions.join(',')}`);
  parts.push(JSON_CONTRACT);

  return parts.filter(Boolean).join('\n');
}

export function buildSystemPrompt(agentName: string): string {
  const normalized = agentName.toLowerCase().replace(/[^a-z]/g, '');
  return loadPromptFile(normalized);
}
