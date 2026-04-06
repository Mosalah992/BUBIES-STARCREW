import { agentDecisionSchema, type AgentDecision } from '@bubies/shared';

export type ParseResult =
  | { ok: true; decision: AgentDecision }
  | { ok: false; error: string; raw: string };

export function parseDecision(raw: string): ParseResult {
  const trimmed = raw.trim();

  let jsonStr = trimmed;
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    jsonStr = fenceMatch[1].trim();
  }

  const braceStart = jsonStr.indexOf('{');
  const braceEnd = jsonStr.lastIndexOf('}');
  if (braceStart === -1 || braceEnd === -1 || braceEnd <= braceStart) {
    return { ok: false, error: 'No JSON object found in LLM output', raw: trimmed };
  }
  jsonStr = jsonStr.slice(braceStart, braceEnd + 1);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (e) {
    return { ok: false, error: `JSON parse failed: ${(e as Error).message}`, raw: trimmed };
  }

  const result = agentDecisionSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    return { ok: false, error: `Schema validation: ${issues}`, raw: trimmed };
  }

  return { ok: true, decision: result.data };
}

export function fallbackDecision(role: string): AgentDecision {
  const map: Record<string, AgentDecision> = {
    GARDENER: {
      action: 'inspect_plants',
      target: 'nearest tray',
      reason: 'Default fallback — visual check on the garden.',
      speech: 'Steady now, little leaves—I’m just looking.',
      priority: 3,
    },
    DOCTOR: {
      action: 'inspect_patient',
      target: 'bay',
      reason: 'Default fallback — sweep the patient queue.',
      speech: 'Bay’s quiet. Good. Let’s keep it that way.',
      priority: 3,
    },
    TECHNICIAN: {
      action: 'inspect_machinery',
      target: 'bench',
      reason: 'Default fallback — walk the equipment.',
      speech: 'Bench readings… nominal enough for government work.',
      priority: 3,
    },
    SLACKER: {
      action: 'nap',
      target: 'beanbag',
      reason: 'Default fallback — if in doubt, nap it out.',
      speech: 'If the station needs me, it knows where the beanbag is.',
      priority: 1,
    },
  };
  return (
    map[role] ?? {
      action: 'wander',
      target: 'corridor',
      reason: 'Unknown role fallback.',
      speech: 'Nobody told me what I am—so I walk.',
      priority: 0,
    }
  );
}
