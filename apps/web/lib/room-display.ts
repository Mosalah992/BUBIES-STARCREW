import type { RoomDto, RoomName } from '@bubies/shared';

export function parseRoomNumbers(room: RoomDto): Record<string, number> {
  try {
    const o = JSON.parse(room.stateJson) as unknown;
    if (typeof o !== 'object' || !o) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'number') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function formatStatLine(roomName: RoomName, state: Record<string, number>): string[] {
  switch (roomName) {
    case 'Hydroponics Garden':
      return [
        `Moisture ${Math.round(state.moisture ?? 0)}%`,
        `Health ${Math.round(state.plantHealth ?? 0)}%`,
        `Growth ${Math.round(state.growth ?? 0)}%`,
      ];
    case 'Med Bay':
      return [
        `Queue ${Math.round(state.patientQueue ?? 0)}`,
        `Supplies ${Math.round(state.supplyLevel ?? 0)}%`,
        `Sanitation ${Math.round(state.sanitation ?? 0)}%`,
      ];
    case 'Workshop / Science Lab':
      return [
        `Machines ${Math.round(state.machineCondition ?? 0)}%`,
        `Stability ${Math.round(state.experimentStability ?? 0)}%`,
        `Power draw ${Math.round(state.powerUsage ?? 0)}%`,
      ];
    case 'Lounge / Rec Room':
      return [
        `Mess ${Math.round(state.messLevel ?? 0)}`,
        `Smoke ${Math.round(state.smokeLevel ?? 0)}`,
        `Morale Δ ${Math.round(state.moraleDrift ?? 0)}`,
      ];
    default:
      return [];
  }
}

export type HealthTier = 'critical' | 'poor' | 'fair' | 'good' | 'excellent';

export function healthTier(value: number, max = 100): HealthTier {
  const pct = (value / max) * 100;
  if (pct < 20) return 'critical';
  if (pct < 40) return 'poor';
  if (pct < 60) return 'fair';
  if (pct < 80) return 'good';
  return 'excellent';
}

export function tierColor(tier: HealthTier): string {
  switch (tier) {
    case 'critical': return 'text-rose-400';
    case 'poor':     return 'text-amber-400';
    case 'fair':     return 'text-yellow-300';
    case 'good':     return 'text-emerald-400';
    case 'excellent': return 'text-cyan-300';
  }
}

export function tierOpacity(tier: HealthTier): number {
  switch (tier) {
    case 'critical': return 0.3;
    case 'poor':     return 0.5;
    case 'fair':     return 0.7;
    case 'good':     return 0.85;
    case 'excellent': return 1;
  }
}

export function mapActivityToPose(activity: string): string {
  const a = activity.toLowerCase();
  if (a.includes('water') || a.includes('irrigat'))    return 'watering';
  if (a.includes('inspect') || a.includes('check'))    return 'inspecting';
  if (a.includes('harvest') || a.includes('carry'))    return 'carrying';
  if (a.includes('plant') || a.includes('kneel'))      return 'kneeling';
  if (a.includes('scan'))                              return 'scanning';
  if (a.includes('treat') || a.includes('heal'))       return 'treating';
  if (a.includes('monitor') || a.includes('read'))     return 'monitoring';
  if (a.includes('weld') || a.includes('repair'))      return 'welding';
  if (a.includes('terminal') || a.includes('analyz'))  return 'terminal';
  if (a.includes('tool') || a.includes('fix'))         return 'tooling';
  if (a.includes('sit') || a.includes('couch'))        return 'sitting';
  if (a.includes('smok') || a.includes('vap'))         return 'smoking';
  if (a.includes('arcade') || a.includes('game'))      return 'gaming';
  if (a.includes('sleep') || a.includes('nap') || a.includes('lie')) return 'lounging';
  return 'idle';
}
