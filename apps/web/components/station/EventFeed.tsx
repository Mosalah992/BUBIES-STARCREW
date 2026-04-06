'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useStationRuntime } from './StationRuntimeContext';

const KIND_ICON: Record<string, string> = {
  SYSTEM: '◆',
  SIMULATION: '▸',
  AGENT: '●',
  INCIDENT: '▲',
  TASK: '◇',
};

function lineColor(kind: string, text: string): string {
  if (kind === 'INCIDENT') return 'text-rose-300';
  if (kind === 'TASK')     return 'text-amber-300';
  if (kind !== 'AGENT')    return 'text-slate-400';
  if (text.startsWith('Chatter ·')) return 'text-violet-300';
  if (text.startsWith('Says ·'))    return 'text-amber-200/90';
  return 'text-emerald-300';
}

export function EventFeed() {
  const { feed } = useStationRuntime();
  const latest = feed.slice(0, 5);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
      <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-amber-600/70">
        Log
      </p>
      <div className="flex min-h-0 flex-col gap-px overflow-hidden font-mono text-[10px] leading-tight">
        <AnimatePresence initial={false}>
          {latest.length === 0 ? (
            <p className="text-slate-600">Listening…</p>
          ) : (
            latest.map((line) => (
              <motion.div
                key={line.id}
                layout
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="flex min-w-0 gap-1 truncate"
              >
                <span className={lineColor(line.kind, line.text)}>
                  {KIND_ICON[line.kind] ?? '·'}
                </span>
                <span className="min-w-0 truncate text-slate-300/90">{line.text}</span>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
