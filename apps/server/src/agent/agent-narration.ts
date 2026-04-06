const ROLE_SHORT: Record<string, string> = {
  GARDENER: 'Gardener',
  DOCTOR: 'Medic',
  TECHNICIAN: 'Tech',
  SLACKER: 'Lounger',
};

export function formatAgentActionLine(input: {
  displayName: string;
  role: string;
  action: string;
  outcome: string;
  summary: string;
}): string {
  const tag = ROLE_SHORT[input.role] ?? input.role;
  return `${input.displayName} (${tag}) · ${input.action} · ${input.outcome}: ${input.summary}`;
}

export function formatAgentCooldownLine(input: {
  displayName: string;
  role: string;
  action: string;
  until: number;
}): string {
  const tag = ROLE_SHORT[input.role] ?? input.role;
  return `${input.displayName} (${tag}) — ${input.action} cooling until sim ${input.until.toFixed(1)}`;
}

export type PeerAgent = { id: string; displayName: string };

/** If speech names another crewmate, return them (for chatter events). */
export function findMentionedCrewmate(
  speech: string,
  selfName: string,
  peers: PeerAgent[],
): PeerAgent | null {
  const trimmed = speech.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  let best: PeerAgent | null = null;
  for (const p of peers) {
    if (p.displayName === selfName) continue;
    const n = p.displayName.toLowerCase();
    if (lower.includes(n)) {
      if (
        !best ||
        p.displayName.length > best.displayName.length
      ) {
        best = p;
      }
    }
  }
  return best;
}

export function roleLabelForUi(role: string): string {
  return ROLE_SHORT[role] ?? role;
}
