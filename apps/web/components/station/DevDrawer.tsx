'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AgentSummaryDto } from '@bubies/shared';
import {
  fetchOllamaHealth,
  postAdminAssignTask,
  postAdminIncident,
  postAdminResetWorld,
  postAdminToggleAgentAutonomy,
  postAgentRun,
  postAgentsRunAll,
} from '../../lib/station-api';
import { useStationRuntime } from './StationRuntimeContext';

const INCIDENT_PRESETS: Array<{
  title: string;
  description: string;
  roomMatch?: string;
}> = [
  {
    title: 'Grid brownout',
    description: 'Main bus undervoltage; non-essential loads shedding.',
  },
  {
    title: 'Hydro leak alarm',
    description: 'Pressure drop in ring-B nutrient loop.',
    roomMatch: 'Hydroponics Garden',
  },
  {
    title: 'Medical surge',
    description: 'Multiple crew flagged for triage — queue overloaded.',
    roomMatch: 'Med Bay',
  },
  {
    title: 'Lab coolant fault',
    description: 'Thermal loop oscillation; experiments on hold.',
    roomMatch: 'Workshop / Science Lab',
  },
  {
    title: 'Lounge electrical arc',
    description: 'Arcade cabinet popped a breaker; smell of ozone.',
    roomMatch: 'Lounge / Rec Room',
  },
];

function sectionTitle(text: string) {
  return (
    <h3 className="mt-6 border-b border-zinc-700 pb-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-amber-500/90 first:mt-0">
      {text}
    </h3>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-0.5 block text-[10px] font-medium uppercase tracking-wide text-zinc-500">
      {children}
    </span>
  );
}

export function DevDrawer() {
  const {
    bundle,
    refresh,
    setSimSpeed,
    focusedAgentId,
    setFocusedAgentId,
    setFocusedRoomId,
  } = useStationRuntime();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [ollama, setOllama] = useState<Awaited<
    ReturnType<typeof fetchOllamaHealth>
  > | null>(null);

  const tickMs = bundle?.simulation.tickIntervalMs ?? 1000;
  const [speedDraft, setSpeedDraft] = useState(tickMs);
  useEffect(() => {
    setSpeedDraft(tickMs);
  }, [tickMs]);

  const roomsSorted = useMemo(
    () => [...(bundle?.rooms ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [bundle?.rooms],
  );

  const pollOllama = useCallback(async () => {
    try {
      setOllama(await fetchOllamaHealth());
    } catch {
      setOllama({
        ok: false,
        baseUrl: '',
        models: [],
        activeModel: '',
        error: 'Request failed',
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void pollOllama();
    const t = setInterval(() => void pollOllama(), 8000);
    return () => clearInterval(t);
  }, [open, pollOllama]);

  const [opError, setOpError] = useState<string | null>(null);

  async function runOp(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setOpError(null);
    try {
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Operation failed';
      setOpError(`${label}: ${msg}`);
    } finally {
      setBusy(null);
    }
  }

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAgentId, setTaskAgentId] = useState('');
  const [taskRoomId, setTaskRoomId] = useState('');
  const [taskPriority, setTaskPriority] = useState(5);

  const [incTitle, setIncTitle] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [incRoomId, setIncRoomId] = useState('');

  useEffect(() => {
    if (!bundle?.agents.length) return;
    if (!taskAgentId) setTaskAgentId(bundle.agents[0]!.id);
  }, [bundle?.agents, taskAgentId]);

  function roomIdForPreset(roomMatch?: string): string | null {
    if (!roomMatch || !bundle) return null;
    return bundle.rooms.find((r) => r.name === roomMatch)?.id ?? null;
  }

  async function submitTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim() || !taskAgentId) return;
    await runOp('task', async () => {
      await postAdminAssignTask({
        assigneeId: taskAgentId,
        title: taskTitle.trim(),
        description: taskDesc,
        targetRoomId: taskRoomId || null,
        priority: taskPriority,
      });
      setTaskTitle('');
      setTaskDesc('');
      await refresh();
    });
  }

  async function submitCustomIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!incTitle.trim()) return;
    await runOp('incident', async () => {
      await postAdminIncident({
        title: incTitle.trim(),
        description: incDesc,
        roomId: incRoomId || null,
      });
      setIncTitle('');
      setIncDesc('');
      await refresh();
    });
  }

  async function triggerPreset(p: (typeof INCIDENT_PRESETS)[number]) {
    const roomId = roomIdForPreset(p.roomMatch);
    await runOp(`inc:${p.title}`, async () => {
      await postAdminIncident({
        title: p.title,
        description: p.description,
        roomId,
      });
      await refresh();
    });
  }

  async function toggleAutonomy(agent: AgentSummaryDto, enabled: boolean) {
    await runOp(`auto:${agent.displayName}`, async () => {
      await postAdminToggleAgentAutonomy({
        agentId: agent.id,
        autonomyEnabled: enabled,
      });
      await refresh();
    });
  }

  async function resetWorld() {
    if (
      !confirm(
        'Reset the entire station world? All simulation state will be re-seeded.',
      )
    ) {
      return;
    }
    await runOp('reset', async () => {
      await postAdminResetWorld();
      setFocusedAgentId(null);
      setFocusedRoomId(null);
      await refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="fixed right-0 top-1/2 z-[72] -translate-y-1/2 rounded-l-lg border border-r-0 border-amber-700/60 bg-zinc-950/95 px-1.5 py-8 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-500 shadow-lg backdrop-blur-sm hover:bg-zinc-900"
      >
        Dev
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Close dev console"
              className="fixed inset-0 z-[68] bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              role="complementary"
              aria-label="Developer console"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
              className="fixed right-0 top-0 z-[72] flex h-full w-full max-w-lg flex-col border-l-4 border-amber-600 bg-zinc-950 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-4 py-3 font-mono">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                    Prototype
                  </p>
                  <h2 className="text-sm font-semibold text-amber-400">
                    Dev and admin console
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded border border-zinc-600 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  Close
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-2 font-mono text-xs text-zinc-200">
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Testing tools only — separate from the in-fiction station UI.
                  No authentication in v1.
                </p>

                {opError && (
                  <div className="mt-2 rounded-lg border border-rose-800/50 bg-rose-950/30 px-3 py-2">
                    <p className="text-[11px] text-rose-200">{opError}</p>
                    <button
                      type="button"
                      onClick={() => setOpError(null)}
                      className="mt-1 text-[10px] text-rose-400 underline hover:text-rose-300"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {sectionTitle('Ollama')}
                {ollama && (
                  <div
                    className={`mt-2 rounded-lg border p-3 ${
                      ollama.ok
                        ? 'border-emerald-900/60 bg-emerald-950/20'
                        : 'border-rose-900/50 bg-rose-950/25'
                    }`}
                  >
                    <p className="text-[11px] font-medium text-zinc-300">
                      {ollama.ok ? 'Reachable' : 'Unavailable'}{' '}
                      <span className="text-zinc-500">
                        · model {ollama.activeModel}
                      </span>
                    </p>
                    <p className="mt-1 break-all text-[10px] text-zinc-500">
                      {ollama.baseUrl}
                    </p>
                    {!ollama.ok && ollama.error && (
                      <p className="mt-1 text-[10px] text-rose-300">{ollama.error}</p>
                    )}
                    {ollama.models.length > 0 && (
                      <p className="mt-1 text-[10px] text-zinc-600">
                        Models: {ollama.models.slice(0, 6).join(', ')}
                        {ollama.models.length > 6 ? '…' : ''}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => void pollOllama()}
                      className="mt-2 rounded border border-zinc-600 px-2 py-1 text-[10px] uppercase text-zinc-400 hover:bg-zinc-800"
                    >
                      Refresh
                    </button>
                  </div>
                )}
                {!ollama && <p className="mt-2 text-zinc-600">Loading…</p>}

                {sectionTitle('Simulation speed')}
                <p className="mt-1 text-[10px] text-zinc-500">
                  Interval between automatic server ticks when auto-run is
                  enabled (min 100 ms). Manual tick stays in the player control
                  bar.
                </p>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <div className="min-w-[8rem] flex-1">
                    <FieldLabel>Tick interval (ms)</FieldLabel>
                    <input
                      type="number"
                      min={100}
                      max={60000}
                      step={50}
                      value={speedDraft}
                      onChange={(e) =>
                        setSpeedDraft(Number.parseInt(e.target.value, 10) || 100)
                      }
                      className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!!busy || speedDraft < 100}
                    onClick={() =>
                      runOp('speed', async () => {
                        await setSimSpeed(speedDraft);
                      })
                    }
                    className="rounded bg-amber-800/80 px-3 py-1.5 text-[11px] font-medium text-amber-100 hover:bg-amber-700 disabled:opacity-40"
                  >
                    {busy === 'speed' ? '…' : 'Apply'}
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[250, 500, 1000, 2000, 5000].map((ms) => (
                    <button
                      key={ms}
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        runOp('speed', async () => {
                          setSpeedDraft(ms);
                          await setSimSpeed(ms);
                        })
                      }
                      className="rounded border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-400 hover:bg-zinc-800 disabled:opacity-40"
                    >
                      {ms}ms
                    </button>
                  ))}
                </div>

                {sectionTitle('Agent AI loop')}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() =>
                      runOp('runall', async () => {
                        await postAgentsRunAll();
                        await refresh();
                      })
                    }
                    className="rounded bg-violet-900/50 px-3 py-1.5 text-[11px] text-violet-100 hover:bg-violet-800/60 disabled:opacity-40"
                  >
                    {busy === 'runall'
                      ? 'Running (Ollama, may take ~60 s)…'
                      : 'Run all agents'}
                  </button>
                  <button
                    type="button"
                    disabled={!!busy || !focusedAgentId}
                    onClick={() =>
                      runOp('run1', async () => {
                        if (!focusedAgentId) return;
                        await postAgentRun(focusedAgentId);
                        await refresh();
                      })
                    }
                    className="rounded border border-violet-700/50 px-3 py-1.5 text-[11px] text-violet-200 hover:bg-violet-950/50 disabled:opacity-40"
                  >
                    {busy === 'run1' ? '…' : 'Run focused agent'}
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-zinc-600">
                  Focus an agent on the station view, then run a single LLM step.
                </p>

                {sectionTitle('Agent autonomy')}
                <ul className="mt-2 space-y-2">
                  {(bundle?.agents ?? []).map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-zinc-900/40 px-2 py-1.5"
                    >
                      <span className="truncate text-[11px] text-zinc-300">
                        {a.displayName}{' '}
                        <span className="text-zinc-600">({a.role})</span>
                      </span>
                      <label className="flex shrink-0 items-center gap-1.5 text-[10px] text-zinc-500">
                        <input
                          type="checkbox"
                          checked={a.autonomyEnabled}
                          disabled={!!busy}
                          onChange={(e) =>
                            void toggleAutonomy(a, e.target.checked)
                          }
                          className="accent-amber-500"
                        />
                        Auto
                      </label>
                    </li>
                  ))}
                </ul>

                {sectionTitle('Assign task')}
                <form onSubmit={(e) => void submitTask(e)} className="mt-2 space-y-2">
                  <div>
                    <FieldLabel>Agent</FieldLabel>
                    <select
                      value={taskAgentId}
                      onChange={(e) => setTaskAgentId(e.target.value)}
                      className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                    >
                      {(bundle?.agents ?? []).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel>Title</FieldLabel>
                    <input
                      required
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                      placeholder="e.g. Patch conduit shielding"
                    />
                  </div>
                  <div>
                    <FieldLabel>Description</FieldLabel>
                    <textarea
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      rows={2}
                      className="w-full resize-none rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                    />
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <FieldLabel>Target room (opt.)</FieldLabel>
                      <select
                        value={taskRoomId}
                        onChange={(e) => setTaskRoomId(e.target.value)}
                        className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                      >
                        <option value="">—</option>
                        {roomsSorted.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-24">
                      <FieldLabel>Priority</FieldLabel>
                      <input
                        type="number"
                        value={taskPriority}
                        onChange={(e) =>
                          setTaskPriority(Number.parseInt(e.target.value, 10) || 0)
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={!!busy}
                    className="w-full rounded bg-sky-900/50 py-2 text-[11px] font-medium text-sky-100 hover:bg-sky-800/50 disabled:opacity-40"
                  >
                    {busy === 'task' ? 'Assigning…' : 'Assign task'}
                  </button>
                </form>

                {sectionTitle('Incidents')}
                <div className="mt-2 flex flex-col gap-1.5">
                  {INCIDENT_PRESETS.map((p) => (
                    <button
                      key={p.title}
                      type="button"
                      disabled={!!busy}
                      onClick={() => void triggerPreset(p)}
                      className="rounded border border-rose-900/40 bg-rose-950/20 px-2 py-1.5 text-left text-[11px] text-rose-100/90 hover:bg-rose-950/35 disabled:opacity-40"
                    >
                      {p.title}
                      <span className="block text-[10px] text-rose-300/60">
                        {p.roomMatch ?? 'Station-wide'}
                      </span>
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => void submitCustomIncident(e)}
                  className="mt-3 space-y-2 border-t border-zinc-800 pt-3"
                >
                  <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                    Custom incident
                  </p>
                  <input
                    value={incTitle}
                    onChange={(e) => setIncTitle(e.target.value)}
                    placeholder="Title"
                    className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                  />
                  <textarea
                    value={incDesc}
                    onChange={(e) => setIncDesc(e.target.value)}
                    placeholder="Description"
                    rows={2}
                    className="w-full resize-none rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                  />
                  <select
                    value={incRoomId}
                    onChange={(e) => setIncRoomId(e.target.value)}
                    className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
                  >
                    <option value="">Room — optional</option>
                    {roomsSorted.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!!busy}
                    className="w-full rounded border border-rose-800/50 py-2 text-[11px] text-rose-200 hover:bg-rose-950/40 disabled:opacity-40"
                  >
                    {busy === 'incident' ? '…' : 'Spawn incident'}
                  </button>
                </form>

                {sectionTitle('World')}
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => void resetWorld()}
                  className="mt-2 w-full rounded border border-orange-700/60 bg-orange-950/30 py-2 text-[11px] font-medium text-orange-200 hover:bg-orange-950/50 disabled:opacity-40"
                >
                  {busy === 'reset' ? 'Resetting…' : 'Reset and re-seed world'}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
