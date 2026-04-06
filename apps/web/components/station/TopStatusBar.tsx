'use client';

import { motion } from 'framer-motion';
import { GAME_TITLE } from '@bubies/shared';
import { useStationRuntime } from './StationRuntimeContext';

const RESOURCE_LABEL: Record<string, string> = {
  grid_power: 'PWR',
  oxygen_reserve: 'O₂',
  biomass_yield: 'BIO',
  med_supplies: 'MED',
  crew_morale: 'MRL',
};

function BrandMark() {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      className="h-7 w-7 shrink-0"
      animate={{ rotate: [0, 1.5, -1.5, 0] }}
      transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
    >
      <circle cx="16" cy="16" r="14" fill="url(#bm-bg)" stroke="#fbbf24" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="6" fill="none" stroke="#fbbf24" strokeWidth="1" opacity="0.6" />
      <circle cx="16" cy="16" r="2.5" fill="#fbbf24" />
      <line x1="16" y1="10" x2="16" y2="5" stroke="#fbbf24" strokeWidth="1" strokeLinecap="round" />
      <line x1="16" y1="22" x2="16" y2="27" stroke="#fbbf24" strokeWidth="1" strokeLinecap="round" />
      <line x1="10" y1="16" x2="5" y2="16" stroke="#fbbf24" strokeWidth="1" strokeLinecap="round" />
      <line x1="22" y1="16" x2="27" y2="16" stroke="#fbbf24" strokeWidth="1" strokeLinecap="round" />
      <defs>
        <radialGradient id="bm-bg" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
      </defs>
    </motion.svg>
  );
}

export function TopStatusBar() {
  const { bundle, simulation, realtimeStatus, loading } = useStationRuntime();

  const sim = bundle?.simulation;
  const resources = simulation?.resources ?? [];

  const chips = [
    resources.find((r) => r.resourceKey === 'grid_power' && r.roomId == null),
    resources.find((r) => r.resourceKey === 'oxygen_reserve' && r.roomId == null),
    resources.find((r) => r.resourceKey === 'crew_morale'),
    resources.find((r) => r.resourceKey === 'biomass_yield'),
  ].filter(Boolean);

  return (
    <header className="fixed left-0 right-0 top-0 z-40 h-12 border-b border-white/[0.06] bg-[rgba(6,8,14,0.88)] backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3 px-3">
        {/* Left: Brand + title */}
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark />
          <div className="min-w-0 leading-none">
            <h1 className="truncate text-sm font-semibold tracking-tight text-amber-100/95">
              {GAME_TITLE}
            </h1>
            <p className="truncate text-[9px] text-slate-500">
              {loading
                ? 'Linking…'
                : bundle
                  ? bundle.station.name
                  : 'Offline'}
            </p>
          </div>
        </div>

        {/* Center: Sim state */}
        {sim && (
          <div className="hidden items-center gap-2 rounded-lg border border-white/[0.06] bg-black/30 px-2.5 py-1 font-mono text-[10px] text-sky-200/85 md:flex">
            <span className={sim.isPaused ? 'text-amber-400' : 'text-emerald-400'}>
              {sim.isPaused ? 'PAUSED' : 'LIVE'}
            </span>
            <span className="text-slate-600">|</span>
            <span>T{sim.tickCount}</span>
            <span className="text-slate-600">|</span>
            <span>{sim.simTime.toFixed(1)}s</span>
          </div>
        )}

        {/* Right: Resources + SSE */}
        <div className="flex items-center gap-1.5">
          {chips.map((r) =>
            r ? (
              <div
                key={r.id}
                className="flex min-w-[3.5rem] flex-col rounded-md border border-emerald-900/30 bg-emerald-950/20 px-2 py-1"
              >
                <span className="text-[7px] uppercase tracking-wider text-emerald-500/80">
                  {RESOURCE_LABEL[r.resourceKey] ?? r.resourceKey}
                </span>
                <span className="font-mono text-[11px] font-semibold text-emerald-100">
                  {Math.round(r.value)}
                  {r.unit ? (
                    <span className="text-[8px] font-normal text-emerald-400/60">
                      {r.unit}
                    </span>
                  ) : null}
                </span>
              </div>
            ) : null,
          )}

          <span
            className={`ml-1 h-1.5 w-1.5 rounded-full ${
              realtimeStatus === 'open' ? 'bg-emerald-400' : 'bg-amber-500 animate-blink'
            }`}
            title={`SSE ${realtimeStatus === 'open' ? 'connected' : 'reconnecting'}`}
          />
        </div>
      </div>
    </header>
  );
}
