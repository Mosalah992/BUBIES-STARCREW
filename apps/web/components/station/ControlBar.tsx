'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { useStationRuntime } from './StationRuntimeContext';

export function ControlBar() {
  const { runTick, pauseSim, resumeSim, bundle, error, clearError } =
    useStationRuntime();
  const [busy, setBusy] = useState<string | null>(null);

  const paused = bundle?.simulation.isPaused ?? false;

  async function run(name: string, fn: () => Promise<void>) {
    setBusy(name);
    try { await fn(); } finally { setBusy(null); }
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mr-1 max-w-[160px] truncate rounded bg-rose-950/80 px-2 py-1 text-[9px] text-rose-200"
        >
          {error}{' '}
          <button
            type="button"
            className="text-rose-400 underline"
            onClick={() => clearError()}
          >
            ×
          </button>
        </motion.div>
      )}

      <button
        type="button"
        disabled={!!busy || paused}
        onClick={() => run('tick', runTick)}
        className="rounded-lg bg-emerald-700/70 px-2.5 py-1.5 text-[10px] font-medium text-white shadow transition hover:bg-emerald-600 disabled:opacity-40"
        title="Advance one tick"
      >
        {busy === 'tick' ? '…' : '▶ Tick'}
      </button>

      {paused ? (
        <button
          type="button"
          disabled={!!busy}
          onClick={() => run('resume', resumeSim)}
          className="rounded-lg border border-sky-500/30 bg-sky-950/40 px-2.5 py-1.5 text-[10px] text-sky-200 transition hover:bg-sky-900/40 disabled:opacity-40"
        >
          {busy === 'resume' ? '…' : 'Resume'}
        </button>
      ) : (
        <button
          type="button"
          disabled={!!busy}
          onClick={() => run('pause', pauseSim)}
          className="rounded-lg border border-amber-500/30 bg-amber-950/40 px-2.5 py-1.5 text-[10px] text-amber-200 transition hover:bg-amber-900/40 disabled:opacity-40"
        >
          {busy === 'pause' ? '…' : 'Pause'}
        </button>
      )}

      {/* Status pip */}
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${
          paused ? 'bg-amber-500 animate-blink' : 'bg-emerald-500'
        }`}
        title={paused ? 'Paused' : 'Live'}
      />
    </div>
  );
}
