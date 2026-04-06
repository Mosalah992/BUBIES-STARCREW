import { randomUUID } from 'node:crypto';
import type { EventLog, Incident } from '@prisma/client';
import type {
  RealtimeAgentPayload,
  RealtimeEventLoggedPayload,
  RealtimeIncidentPayload,
  RealtimeMessage,
  RealtimeRoomPayload,
  RealtimeSimulationPayload,
} from '@bubies/shared';

type Client = {
  id: string;
  write: (chunk: string) => void;
};

export class RealtimeHub {
  private seq = 0;
  private clients = new Map<string, Client>();

  addClient(write: (chunk: string) => void): string {
    const id = randomUUID();
    this.clients.set(id, { id, write });
    return id;
  }

  removeClient(id: string): void {
    this.clients.delete(id);
  }

  private broadcastPartial(partial: Omit<RealtimeMessage, 'seq' | 'ts'> & { ts?: string }): void {
    const ts = partial.ts ?? new Date().toISOString();
    const seq = ++this.seq;
    const msg = { ...partial, seq, ts } as RealtimeMessage;
    const line = `data: ${JSON.stringify(msg)}\n\n`;
    for (const c of this.clients.values()) {
      try {
        c.write(line);
      } catch {
        /* socket gone */
      }
    }
  }

  emitSimulationUpdated(payload: RealtimeSimulationPayload): void {
    this.broadcastPartial({ type: 'simulation_updated', payload });
  }

  emitAgentUpdated(payload: RealtimeAgentPayload): void {
    this.broadcastPartial({ type: 'agent_updated', payload });
  }

  emitRoomUpdated(payload: RealtimeRoomPayload): void {
    this.broadcastPartial({ type: 'room_updated', payload });
  }

  emitIncidentCreated(payload: RealtimeIncidentPayload): void {
    this.broadcastPartial({ type: 'incident_created', payload });
  }

  emitEventLogged(row: EventLog): void {
    const payload: RealtimeEventLoggedPayload = {
      id: row.id,
      kind: row.kind,
      message: row.message,
      occurredAt: row.occurredAt.toISOString(),
      agentId: row.agentId,
      roomId: row.roomId,
      incidentId: row.incidentId,
    };
    this.broadcastPartial({ type: 'event_logged', payload });
  }

  clientCount(): number {
    return this.clients.size;
  }
}

let hub: RealtimeHub | null = null;

export function initRealtimeHub(): RealtimeHub {
  hub = new RealtimeHub();
  return hub;
}

export function getRealtimeHub(): RealtimeHub | null {
  return hub;
}

export function incidentRowToPayload(inc: Incident): RealtimeIncidentPayload {
  return {
    id: inc.id,
    stationId: inc.stationId,
    title: inc.title,
    description: inc.description,
    status: inc.status,
    roomId: inc.roomId,
    openedAt: inc.openedAt.toISOString(),
  };
}
