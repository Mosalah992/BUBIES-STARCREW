'use client';

import { motion } from 'framer-motion';
import type { AgentSummaryDto, AgentRoleDto } from '@bubies/shared';

const ROLE_BG: Record<AgentRoleDto, string> = {
  GARDENER: 'from-emerald-600 to-emerald-900',
  DOCTOR: 'from-sky-500 to-cyan-800',
  TECHNICIAN: 'from-amber-500 to-orange-800',
  SLACKER: 'from-violet-500 to-purple-900',
};

const ROLE_ICON: Record<AgentRoleDto, string> = {
  GARDENER: '🌿',
  DOCTOR: '🩺',
  TECHNICIAN: '⚙️',
  SLACKER: '🎮',
};

function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  if (p.length >= 2) return (p[0][0] + p[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || '??';
}

type Props = {
  agent: AgentSummaryDto;
  focused: boolean;
  onFocus: () => void;
};

export function AgentCard({ agent, focused, onFocus }: Props) {
  const bg = ROLE_BG[agent.role];
  const icon = ROLE_ICON[agent.role];

  return (
    <motion.button
      type="button"
      onClick={onFocus}
      whileHover={{ y: -2, scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`relative flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors ${
        focused
          ? 'bg-amber-500/15 ring-1 ring-amber-400/50'
          : 'hover:bg-white/5'
      } ${!agent.autonomyEnabled ? 'opacity-60' : ''}`}
      title={`${agent.displayName} — ${agent.activityStatus}`}
    >
      <motion.div
        className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${bg} shadow-md`}
        animate={{ y: [0, -1.5, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="font-mono text-[10px] font-bold text-white/90">
          {initials(agent.displayName)}
        </span>
        <span className="absolute -right-0.5 -top-0.5 text-[10px]" aria-hidden>
          {icon}
        </span>
      </motion.div>

      <div className="hidden min-w-0 text-left sm:block">
        <p className="truncate text-[10px] font-medium leading-tight text-amber-100/90">
          {agent.displayName}
        </p>
        <p className="truncate text-[9px] leading-tight text-slate-500">
          {agent.activityStatus.slice(0, 24)}
        </p>
      </div>

      {!agent.autonomyEnabled && (
        <span className="absolute -left-0.5 -top-0.5 rounded bg-rose-950/95 px-0.5 text-[6px] font-bold text-rose-300">
          OFF
        </span>
      )}
    </motion.button>
  );
}
