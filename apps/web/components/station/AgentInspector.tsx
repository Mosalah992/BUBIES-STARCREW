'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useStationRuntime } from './StationRuntimeContext';
import type { AgentRoleDto } from '@bubies/shared';

const ROLE_LABEL: Record<AgentRoleDto, string> = {
  GARDENER: 'Gardener',
  DOCTOR: 'Ship doctor',
  TECHNICIAN: 'Tech & science',
  SLACKER: 'Professional loafer',
};

const ROLE_EMOJI: Record<AgentRoleDto, string> = {
  GARDENER: '🌿',
  DOCTOR: '🩺',
  TECHNICIAN: '⚙️',
  SLACKER: '🎮',
};

export function AgentInspector() {
  const {
    focusedAgentId,
    setFocusedAgentId,
    agentDetail,
    agentDetailLoading,
    bundle,
  } = useStationRuntime();

  const summary = bundle?.agents.find((a) => a.id === focusedAgentId);

  return (
    <AnimatePresence>
      {focusedAgentId && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setFocusedAgentId(null)}
        >
          <motion.aside
            role="dialog"
            aria-label="Agent inspector"
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 280, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="h-full w-full max-w-md cursor-default border-l border-amber-500/20 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-500/80">
                  Crew focus
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-amber-50">
                  {agentDetail?.displayName ??
                    summary?.displayName ??
                    '…'}
                </h2>
                <p className="text-sm text-slate-500">
                  {ROLE_LABEL[
                    (summary?.role ??
                      agentDetail?.role) as AgentRoleDto
                  ] ?? ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFocusedAgentId(null)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10"
              >
                Done
              </button>
            </div>

            {agentDetailLoading && (
              <p className="mt-8 text-sm text-slate-500">Loading dossier…</p>
            )}

            {!agentDetailLoading && agentDetail && (
              <>
                <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    Activity
                  </p>
                  <p className="mt-1 text-sky-200">{agentDetail.activityStatus}</p>
                  <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">
                    Location
                  </p>
                  <p className="mt-1 text-slate-300">
                    {agentDetail.currentRoomName ?? 'Unknown sector'}
                  </p>
                  <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">
                    Autonomy
                  </p>
                  <p
                    className={
                      agentDetail.autonomyEnabled
                        ? 'mt-1 text-emerald-200/90'
                        : 'mt-1 text-rose-300/90'
                    }
                  >
                    {agentDetail.autonomyEnabled
                      ? 'On — AI loop may run'
                      : 'Off — use Dev console to run steps manually'}
                  </p>
                </div>

                {(() => {
                  const role = agentDetail.role as AgentRoleDto;
                  const quip = agentDetail.recentSpeech.find((s) =>
                    s.speech.trim(),
                  )?.speech;
                  if (!quip?.trim()) return null;
                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="relative mt-6"
                    >
                      <div className="absolute -left-1 top-3 h-3 w-3 rotate-45 border-b border-l border-amber-500/30 bg-slate-900/90" />
                      <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-slate-900/95 to-slate-950/95 px-4 py-3 shadow-lg">
                        <div className="flex items-center gap-2">
                          <span className="text-lg" aria-hidden>
                            {ROLE_EMOJI[role]}
                          </span>
                          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-amber-500/75">
                            On comms
                          </p>
                        </div>
                        <p className="mt-2 font-serif text-[15px] italic leading-snug text-amber-50/95">
                          &ldquo;{quip.trim()}&rdquo;
                        </p>
                      </div>
                    </motion.div>
                  );
                })()}

                <div className="mt-6">
                  <h3 className="text-sm font-medium text-amber-200/90">
                    Recent thoughts &amp; lines
                  </h3>
                  <ul className="mt-2 max-h-52 space-y-2 overflow-y-auto text-xs">
                    {agentDetail.recentSpeech.length === 0 && (
                      <li className="rounded-lg border border-white/5 bg-black/15 px-3 py-2 text-slate-600">
                        No dialogue logged yet. Run this crewmate from the Dev
                        console or advance the sim.
                      </li>
                    )}
                    {agentDetail.recentSpeech.map((s) => (
                      <li
                        key={s.id}
                        className="rounded-lg border border-white/8 bg-black/25 px-3 py-2 leading-relaxed"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                          <span>
                            {new Date(s.createdAt).toLocaleTimeString()}
                          </span>
                          {s.tickCount != null && (
                            <span>tick {s.tickCount}</span>
                          )}
                          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-slate-400">
                            {s.actionKey || '—'}
                          </span>
                          {s.outcome && (
                            <span className="text-slate-600">{s.outcome}</span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">
                          <span className="font-medium text-slate-600">
                            Intent:{' '}
                          </span>
                          {s.reason || '—'}
                        </p>
                        {s.speech.trim() ? (
                          <p className="mt-1 text-[12px] text-sky-200/90">
                            &ldquo;{s.speech.trim()}&rdquo;
                          </p>
                        ) : null}
                        {s.chatterTargetName ? (
                          <p className="mt-1 text-[11px] text-violet-400/85">
                            To: {s.chatterTargetName}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <h3 className="text-sm font-medium text-amber-200/90">
                    Recent memories
                  </h3>
                  <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto text-sm text-slate-400">
                    {agentDetail.memories.length === 0 && (
                      <li className="text-slate-600">No memories on file.</li>
                    )}
                    {agentDetail.memories.slice(0, 12).map((m) => (
                      <li
                        key={m.id}
                        className="rounded-lg border border-white/5 bg-black/20 px-3 py-2 text-xs leading-relaxed"
                      >
                        {m.body}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
