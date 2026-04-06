import { ROLE_ALLOWED_ACTIONS, type AgentAction, type AgentDecision } from '@bubies/shared';

const SAFE_SLACK = ROLE_ALLOWED_ACTIONS.SLACKER[0] ?? 'wander';

export type ValidationResult =
  | { valid: true; decision: AgentDecision }
  | { valid: false; reason: string; corrected: AgentDecision };

export function validateDecision(
  decision: AgentDecision,
  role: string,
): ValidationResult {
  const allowed = ROLE_ALLOWED_ACTIONS[role];
  if (!allowed || allowed.length === 0) {
    return {
      valid: false,
      reason: `Unknown role: ${role}`,
      corrected: { ...decision, action: SAFE_SLACK, target: 'self', reason: 'Unknown role — slacking.' },
    };
  }

  if (!allowed.includes(decision.action)) {
    const fallbackAction = findBestFallback(decision.action, allowed);
    return {
      valid: false,
      reason: `Action "${decision.action}" not allowed for role ${role}. Corrected to "${fallbackAction}".`,
      corrected: { ...decision, action: fallbackAction },
    };
  }

  const sanitized: AgentDecision = {
    action: decision.action,
    target: decision.target.slice(0, 200),
    reason: decision.reason.slice(0, 500),
    speech: decision.speech.slice(0, 220),
    priority: Math.max(0, Math.min(10, Math.round(decision.priority))),
  };

  return { valid: true, decision: sanitized };
}

function findBestFallback(_attempted: string, allowed: AgentAction[]): AgentAction {
  const workFirst = allowed.filter((a) => a !== 'wander' && a !== 'nap');
  return workFirst[0] ?? allowed[0];
}
