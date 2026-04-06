'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { IncidentDto, StationBundle, SimulationResponse } from '@bubies/shared';
import type { RealtimeMessage } from '@bubies/shared';
import {
  fetchAgentDetail,
  fetchSimulationSnapshot,
  fetchStationBundle,
  getApiBase,
  postSimulationPause,
  postSimulationResume,
  postSimulationSpeed,
  postSimulationTick,
} from '../../lib/station-api';
import { subscribeStarcrewRealtime } from '../../lib/starcrew-realtime';
import type { RealtimeConnectionStatus } from '../../lib/starcrew-realtime';

export type FeedLine = {
  id: string;
  kind: string;
  text: string;
  at: string;
};

type StationRuntimeValue = {
  bundle: StationBundle | null;
  simulation: SimulationResponse | null;
  loading: boolean;
  error: string | null;
  realtimeStatus: RealtimeConnectionStatus;
  focusedRoomId: string | null;
  focusedAgentId: string | null;
  feed: FeedLine[];
  setFocusedRoomId: (id: string | null) => void;
  setFocusedAgentId: (id: string | null) => void;
  refresh: () => Promise<void>;
  clearError: () => void;
  runTick: () => Promise<void>;
  pauseSim: () => Promise<void>;
  resumeSim: () => Promise<void>;
  setSimSpeed: (tickIntervalMs: number) => Promise<void>;
  /** Load agent detail for inspector */
  loadAgentDetail: (id: string) => Promise<void>;
  agentDetail: import('@bubies/shared').AgentDetailDto | null;
  agentDetailLoading: boolean;
};

const Ctx = createContext<StationRuntimeValue | null>(null);

function incidentFromRealtime(p: RealtimeMessage & { type: 'incident_created' }): IncidentDto {
  return {
    id: p.payload.id,
    stationId: p.payload.stationId,
    title: p.payload.title,
    description: p.payload.description,
    status: p.payload.status,
    roomId: p.payload.roomId,
    openedAt: p.payload.openedAt,
    updatedAt: p.payload.openedAt,
    resolvedAt: null,
  };
}

export function StationRuntimeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const apiBase = useMemo(() => getApiBase(), []);
  const [bundle, setBundle] = useState<StationBundle | null>(null);
  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeConnectionStatus>('connecting');
  const [focusedRoomId, setFocusedRoomId] = useState<string | null>(null);
  const [focusedAgentId, setFocusedAgentId] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedLine[]>([]);
  const [agentDetail, setAgentDetail] =
    useState<import('@bubies/shared').AgentDetailDto | null>(null);
  const [agentDetailLoading, setAgentDetailLoading] = useState(false);

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [b, s] = await Promise.all([
        fetchStationBundle(apiBase),
        fetchSimulationSnapshot(apiBase),
      ]);
      setBundle(b);
      setSimulation(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load station');
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      void refresh();
    }, 450);
  }, [refresh]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const unsub = subscribeStarcrewRealtime(
      apiBase,
      (msg: RealtimeMessage) => {
        if (msg.type === 'event_logged') {
          setFeed((prev) => {
            const line: FeedLine = {
              id: msg.payload.id,
              kind: msg.payload.kind,
              text: msg.payload.message,
              at: msg.payload.occurredAt,
            };
            if (prev.some((p) => p.id === line.id)) return prev;
            return [line, ...prev].slice(0, 100);
          });
          return;
        }

        if (msg.type === 'incident_created') {
          setSimulation((prev) => {
            if (!prev) return prev;
            const row = incidentFromRealtime(msg);
            if (prev.incidents.some((i) => i.id === row.id)) return prev;
            return { ...prev, incidents: [row, ...prev.incidents] };
          });
          setFeed((prev) => [
            {
              id: `inc-${msg.payload.id}`,
              kind: 'INCIDENT',
              text: `New: ${msg.payload.title}`,
              at: msg.payload.openedAt,
            },
            ...prev,
          ].slice(0, 100));
          scheduleRefresh();
          return;
        }

        if (
          msg.type === 'simulation_updated' ||
          msg.type === 'room_updated' ||
          msg.type === 'agent_updated'
        ) {
          scheduleRefresh();
        }
      },
      setRealtimeStatus,
      { maxBackoffMs: 30_000 },
    );
    return unsub;
  }, [apiBase, scheduleRefresh]);

  const runTick = useCallback(async () => {
    setError(null);
    try {
      await postSimulationTick(apiBase);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tick failed');
    }
  }, [apiBase, refresh]);

  const pauseSim = useCallback(async () => {
    setError(null);
    try {
      await postSimulationPause(apiBase);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Pause failed');
    }
  }, [apiBase, refresh]);

  const resumeSim = useCallback(async () => {
    setError(null);
    try {
      await postSimulationResume(apiBase);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Resume failed');
    }
  }, [apiBase, refresh]);

  const setSimSpeed = useCallback(
    async (tickIntervalMs: number) => {
      setError(null);
      try {
        await postSimulationSpeed(tickIntervalMs, apiBase);
        await refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Speed update failed');
      }
    },
    [apiBase, refresh],
  );

  const loadAgentDetail = useCallback(
    async (id: string) => {
      setAgentDetailLoading(true);
      setAgentDetail(null);
      try {
        const d = await fetchAgentDetail(id, apiBase);
        setAgentDetail(d);
      } catch {
        setAgentDetail(null);
      } finally {
        setAgentDetailLoading(false);
      }
    },
    [apiBase],
  );

  useEffect(() => {
    if (focusedAgentId) void loadAgentDetail(focusedAgentId);
    else {
      setAgentDetail(null);
      setAgentDetailLoading(false);
    }
  }, [focusedAgentId, loadAgentDetail]);

  const clearError = useCallback(() => setError(null), []);

  const value: StationRuntimeValue = {
    bundle,
    simulation,
    loading,
    error,
    realtimeStatus,
    focusedRoomId,
    focusedAgentId,
    feed,
    setFocusedRoomId,
    setFocusedAgentId,
    refresh,
    clearError,
    runTick,
    pauseSim,
    resumeSim,
    setSimSpeed,
    loadAgentDetail,
    agentDetail,
    agentDetailLoading,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStationRuntime(): StationRuntimeValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useStationRuntime requires StationRuntimeProvider');
  }
  return v;
}
