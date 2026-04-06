import type { PrismaClient } from '@prisma/client';
import type { TickResult } from '@bubies/shared';
import { executeWorldTick } from './world-tick.js';
import { requireStationId } from '../world/station-scope.js';
import { getRealtimeHub } from '../realtime/hub.js';
import { round } from './math.js';

async function emitSimSnap(prisma: PrismaClient, stationId: string) {
  const s = await prisma.simulationState.findUniqueOrThrow({ where: { stationId } });
  getRealtimeHub()?.emitSimulationUpdated({
    tickCount: s.tickCount,
    simTime: round(s.simTime, 2),
    isPaused: s.isPaused,
    tickIntervalMs: s.tickIntervalMs,
  });
}

/**
 * High-level simulation engine that owns the tick loop.
 *
 * For now all ticks are triggered manually via `manualTick()`.
 * `startAutoTick()` / `stopAutoTick()` set up the scheduling
 * structure for future server-side auto-ticking (e.g. setInterval
 * or a proper game-loop timer).
 */
export function createSimulationEngine(prisma: PrismaClient) {
  let autoTickTimer: ReturnType<typeof setInterval> | null = null;

  return {
    /** Execute a single world tick. Returns the tick summary. */
    async manualTick(): Promise<TickResult> {
      return executeWorldTick(prisma);
    },

    /** Pause the simulation clock. Future ticks become no-ops. */
    async pause(): Promise<{ isPaused: boolean; tickCount: number }> {
      const stationId = await requireStationId(prisma);
      const state = await prisma.simulationState.update({
        where: { stationId },
        data: { isPaused: true },
      });
      this.stopAutoTick();
      await emitSimSnap(prisma, stationId);
      return { isPaused: state.isPaused, tickCount: state.tickCount };
    },

    /** Resume the simulation clock. */
    async resume(): Promise<{ isPaused: boolean; tickCount: number }> {
      const stationId = await requireStationId(prisma);
      const state = await prisma.simulationState.update({
        where: { stationId },
        data: { isPaused: false },
      });
      await emitSimSnap(prisma, stationId);
      return { isPaused: state.isPaused, tickCount: state.tickCount };
    },

    /** Change tick interval (minimum 100 ms). */
    async setSpeed(tickIntervalMs: number): Promise<{
      tickIntervalMs: number;
      isPaused: boolean;
    }> {
      const stationId = await requireStationId(prisma);
      const clamped = Math.max(100, Math.round(tickIntervalMs));
      const state = await prisma.simulationState.update({
        where: { stationId },
        data: { tickIntervalMs: clamped },
      });
      await emitSimSnap(prisma, stationId);
      return {
        tickIntervalMs: state.tickIntervalMs,
        isPaused: state.isPaused,
      };
    },

    /**
     * Start an automatic tick loop on the server.
     * Reads the current tickIntervalMs and fires `executeWorldTick`
     * on that cadence. Stops itself if the simulation is paused.
     *
     * This is intentionally simple (setInterval) — swap to a
     * monotonic game-loop or worker thread when needed.
     */
    async startAutoTick(): Promise<void> {
      this.stopAutoTick();
      const stationId = await requireStationId(prisma);
      const state = await prisma.simulationState.findUniqueOrThrow({
        where: { stationId },
      });
      if (state.isPaused) return;

      autoTickTimer = setInterval(async () => {
        try {
          const current = await prisma.simulationState.findUniqueOrThrow({
            where: { stationId },
          });
          if (current.isPaused) {
            this.stopAutoTick();
            return;
          }
          await executeWorldTick(prisma);
        } catch (err) {
          console.error('[SimulationEngine] auto-tick error:', err);
          this.stopAutoTick();
        }
      }, state.tickIntervalMs);
    },

    /** Stop the automatic tick loop. */
    stopAutoTick(): void {
      if (autoTickTimer) {
        clearInterval(autoTickTimer);
        autoTickTimer = null;
      }
    },

    /** Whether auto-tick is currently running. */
    get isAutoTicking(): boolean {
      return autoTickTimer !== null;
    },
  };
}

export type SimulationEngine = ReturnType<typeof createSimulationEngine>;
