import type { PrismaClient } from '@prisma/client';
import { EventKind } from '@prisma/client';
import { chancePerSecond } from './math.js';
import { createStationEventLog } from '../world/event-log-notify.js';
import { getRealtimeHub, incidentRowToPayload } from '../realtime/hub.js';

type IncidentRule = {
  check: (stateJson: Record<string, number>) => boolean;
  probability: number;
  title: string;
  description: string;
};

const ROOM_INCIDENT_RULES: Record<string, IncidentRule[]> = {
  'Hydroponics Garden': [
    {
      check: (s) => s.anomalyRisk > 40,
      probability: 0.012,
      title: 'Fungal contamination detected in tray 3',
      description: 'Anomaly risk threshold exceeded — spores spreading across root mesh.',
    },
    {
      check: (s) => s.moisture < 15,
      probability: 0.02,
      title: 'Irrigation pump failure',
      description: 'Moisture near zero — auto-irrigation offline.',
    },
    {
      check: (s) => s.plantHealth < 25,
      probability: 0.015,
      title: 'Mass crop die-off in progress',
      description: 'Plant health critical — food supply at risk.',
    },
  ],
  'Med Bay': [
    {
      check: (s) => s.supplyLevel < 15,
      probability: 0.018,
      title: 'Medical supply shortage',
      description: 'Cannot perform treatments — restocking urgent.',
    },
    {
      check: (s) => s.sanitation < 30,
      probability: 0.015,
      title: 'Biohazard risk in Med Bay',
      description: 'Sanitation below safe levels — quarantine protocols may be needed.',
    },
    {
      check: (s) => s.treatmentUrgency > 70,
      probability: 0.01,
      title: 'Urgent medical case escalation',
      description: 'Treatment urgency critical — crew member at risk.',
    },
  ],
  'Workshop / Science Lab': [
    {
      check: (s) => s.machineCondition < 25,
      probability: 0.015,
      title: 'CNC lathe bearing seized',
      description: 'Machinery too degraded to operate safely.',
    },
    {
      check: (s) => s.experimentStability < 20,
      probability: 0.02,
      title: 'Reagent containment breach',
      description: 'Experiment destabilized — corrosive leak possible.',
    },
    {
      check: (s) => s.powerUsage > 85,
      probability: 0.012,
      title: 'Circuit overload in workshop',
      description: 'Power draw exceeded safe threshold — breaker trip imminent.',
    },
  ],
  'Lounge / Rec Room': [
    {
      check: (s) => s.messLevel > 80,
      probability: 0.015,
      title: 'Pest sighting in lounge',
      description: 'Accumulated mess attracted micro-fauna — cleanup required.',
    },
    {
      check: (s) => s.smokeLevel > 50,
      probability: 0.018,
      title: 'Smoke alarm triggered',
      description: 'Ventilation clogged — visibility dropping in rec room.',
    },
    {
      check: (s) => s.moraleDrift < -30,
      probability: 0.01,
      title: 'Crew argument erupted',
      description: 'Low morale boiled over into a confrontation in the lounge.',
    },
  ],
};

export type GeneratedIncident = {
  title: string;
  description: string;
  roomId: string;
  roomName: string;
};

export function evaluateIncidents(
  rooms: Array<{ id: string; name: string; stateJson: string }>,
  dt: number,
): GeneratedIncident[] {
  const results: GeneratedIncident[] = [];

  for (const room of rooms) {
    const rules = ROOM_INCIDENT_RULES[room.name];
    if (!rules) continue;

    let state: Record<string, number>;
    try {
      state = JSON.parse(room.stateJson);
    } catch {
      continue;
    }

    for (const rule of rules) {
      if (rule.check(state) && chancePerSecond(rule.probability, dt)) {
        results.push({
          title: rule.title,
          description: rule.description,
          roomId: room.id,
          roomName: room.name,
        });
      }
    }
  }

  return results;
}

export async function commitIncidents(
  prisma: PrismaClient,
  stationId: string,
  incidents: GeneratedIncident[],
): Promise<string[]> {
  const ids: string[] = [];
  for (const inc of incidents) {
    const row = await prisma.incident.create({
      data: {
        stationId,
        title: inc.title,
        description: inc.description,
        status: 'OPEN',
        roomId: inc.roomId,
      },
    });
    await createStationEventLog(prisma, {
      stationId,
      kind: EventKind.INCIDENT,
      message: `Incident opened: ${inc.title}`,
      payload: { roomName: inc.roomName },
      roomId: inc.roomId,
      incidentId: row.id,
    });
    getRealtimeHub()?.emitIncidentCreated(incidentRowToPayload(row));
    ids.push(row.id);
  }
  return ids;
}
