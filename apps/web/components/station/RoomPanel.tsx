'use client';

import { motion } from 'framer-motion';
import type { AgentSummaryDto, AgentRoleDto } from '@bubies/shared';
import type { RoomName } from '@bubies/shared';
import type { RoomDto } from '@bubies/shared';
import { parseRoomNumbers, healthTier, tierOpacity, mapActivityToPose } from '../../lib/room-display';
import { InteractableObject } from './InteractableObject';
import { AgentSprite } from './AgentSprite';

type Props = {
  room: RoomDto;
  selected: boolean;
  agents: AgentSummaryDto[];
  onSelect: () => void;
};

export function RoomPanel({ room, selected, agents, onSelect }: Props) {
  const name = room.name as RoomName;
  const state = parseRoomNumbers(room);

  return (
    <motion.div
      layout
      onClick={onSelect}
      className={`group relative flex cursor-pointer flex-col overflow-hidden transition-all ${
        selected
          ? 'ring-2 ring-amber-400/50 ring-offset-1 ring-offset-black'
          : 'hover:ring-1 hover:ring-white/15'
      }`}
    >
      <RoomEnvironment roomName={name} state={state} agents={agents} />

      {/* Bottom HUD overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-2 pt-8">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-amber-100/95 drop-shadow-md">
              {room.name}
            </h3>
            {agents.length > 0 && (
              <p className="mt-0.5 text-[10px] text-emerald-300/80">
                {agents.map((a) => a.displayName).join(', ')}
              </p>
            )}
          </div>
          <RoomStatChips roomName={name} state={state} />
        </div>
      </div>

      {/* Subtle border glow */}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] border border-white/[0.06]" />
    </motion.div>
  );
}

function RoomStatChips({ roomName, state }: { roomName: RoomName; state: Record<string, number> }) {
  const chips = getKeyStats(roomName, state);
  return (
    <div className="flex shrink-0 gap-1">
      {chips.map((c) => {
        const tier = healthTier(c.value, c.max);
        const op = tierOpacity(tier);
        return (
          <span
            key={c.label}
            className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] backdrop-blur-sm"
            style={{ color: `rgba(186, 230, 253, ${op})` }}
          >
            {c.label} {Math.round(c.value)}
          </span>
        );
      })}
    </div>
  );
}

function getKeyStats(roomName: RoomName, s: Record<string, number>) {
  switch (roomName) {
    case 'Hydroponics Garden':
      return [
        { label: 'H2O', value: s.moisture ?? 0, max: 100 },
        { label: 'HP', value: s.plantHealth ?? 0, max: 100 },
      ];
    case 'Med Bay':
      return [
        { label: 'SUP', value: s.supplyLevel ?? 0, max: 100 },
        { label: 'SAN', value: s.sanitation ?? 0, max: 100 },
      ];
    case 'Workshop / Science Lab':
      return [
        { label: 'MCH', value: s.machineCondition ?? 0, max: 100 },
        { label: 'STB', value: s.experimentStability ?? 0, max: 100 },
      ];
    case 'Lounge / Rec Room':
      return [
        { label: 'MESS', value: s.messLevel ?? 0, max: 10 },
        { label: 'SMK', value: s.smokeLevel ?? 0, max: 10 },
      ];
    default:
      return [];
  }
}

/* ─── Room Environments ─────────────────────────────────────── */

function RoomEnvironment({
  roomName,
  state,
  agents,
}: {
  roomName: RoomName;
  state: Record<string, number>;
  agents: AgentSummaryDto[];
}) {
  switch (roomName) {
    case 'Hydroponics Garden':
      return <HydroponicsEnv state={state} agents={agents} />;
    case 'Med Bay':
      return <MedBayEnv state={state} agents={agents} />;
    case 'Workshop / Science Lab':
      return <WorkshopEnv state={state} agents={agents} />;
    case 'Lounge / Rec Room':
      return <LoungeEnv state={state} agents={agents} />;
    default:
      return <div className="absolute inset-0 bg-slate-900" />;
  }
}

/* ─── Hydroponics Garden ─────────────────────────────────────── */

function HydroponicsEnv({ state, agents }: { state: Record<string, number>; agents: AgentSummaryDto[] }) {
  const moisture = state.moisture ?? 50;
  const health = state.plantHealth ?? 50;
  const growth = state.growth ?? 50;
  const hTier = healthTier(health);
  const plantSat = hTier === 'critical' ? 0.4 : hTier === 'poor' ? 0.6 : 1;
  const droopAngle = hTier === 'critical' ? 12 : hTier === 'poor' ? 6 : 0;
  const mistOpacity = Math.min(moisture / 100, 0.6);

  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#0d2015] via-[#081a0e] to-[#040e07]">
      {/* Ceiling glow lamps */}
      {[15, 40, 65, 88].map((x, i) => (
        <motion.div
          key={`lamp-${i}`}
          className="absolute top-0"
          style={{ left: `${x}%` }}
          animate={{ opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 3 + i * 0.5, repeat: Infinity }}
        >
          <div className="h-3 w-6 -translate-x-1/2 rounded-b-full bg-fuchsia-400/40 shadow-lg shadow-fuchsia-500/30" />
          <div className="absolute -bottom-8 left-1/2 h-10 w-12 -translate-x-1/2 bg-gradient-to-b from-fuchsia-400/15 to-transparent blur-sm" />
        </motion.div>
      ))}

      {/* Water pipes along ceiling */}
      <div className="absolute left-0 right-0 top-4 h-1 bg-gradient-to-r from-transparent via-cyan-800/30 to-transparent" />
      <div className="absolute left-0 right-0 top-6 h-0.5 bg-gradient-to-r from-transparent via-teal-600/20 to-transparent" />

      {/* Planter beds */}
      {[8, 30, 55, 78].map((x, i) => (
        <InteractableObject
          key={`planter-${i}`}
          label={['Planter A', 'Planter B', 'Planter C', 'Planter D'][i]}
          value={Math.round(health + (i % 2 ? 3 : -2))}
          unit="%"
          hint={`Growth ${Math.round(growth)}%`}
          className="absolute"
          style={{ left: `${x}%`, bottom: '18%', width: '18%' }}
          glowColor="rgba(52,211,153,0.3)"
        >
          <div>
            <div className="relative h-6 w-full rounded-sm border border-emerald-900/60 bg-gradient-to-b from-amber-950/80 to-amber-950/50" />
            <motion.div
              className="absolute -top-8 left-1/2 w-4 -translate-x-1/2 origin-bottom"
              animate={{ rotate: [-2 - droopAngle, 2, -2 - droopAngle] }}
              transition={{ duration: 3 + i * 0.3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ filter: `saturate(${plantSat})` }}
            >
              <div className="mx-auto h-8 w-1.5 rounded-t-full bg-gradient-to-t from-emerald-800 to-lime-500" />
              {[0, 1, 2].map((l) => (
                <motion.div
                  key={l}
                  className="absolute w-3 rounded-full bg-emerald-500/80"
                  style={{
                    height: 4,
                    left: l % 2 ? -3 : 4,
                    top: 2 + l * 8,
                    transform: `rotate(${l % 2 ? -25 : 25}deg)`,
                  }}
                  animate={{ rotate: [l % 2 ? -25 : 25, l % 2 ? -20 : 20, l % 2 ? -25 : 25] }}
                  transition={{ duration: 4, repeat: Infinity, delay: l * 0.2 }}
                />
              ))}
            </motion.div>
          </div>
        </InteractableObject>
      ))}

      {/* Vine overlays */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-35" viewBox="0 0 100 100" preserveAspectRatio="none">
        <motion.path
          d="M5 0 Q15 20 10 40 Q20 55 15 75 Q10 90 20 100"
          fill="none" stroke="rgb(34 197 94 / 0.6)" strokeWidth="0.4" vectorEffect="non-scaling-stroke"
          animate={{ pathLength: [0.9, 1, 0.9] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.path
          d="M90 0 Q80 25 85 50 Q95 65 88 80 Q82 95 90 100"
          fill="none" stroke="rgb(34 197 94 / 0.5)" strokeWidth="0.35" vectorEffect="non-scaling-stroke"
          animate={{ pathLength: [0.92, 1, 0.92] }}
          transition={{ duration: 10, repeat: Infinity }}
        />
      </svg>

      {/* Mist / humidity layer */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-emerald-200/[0.07] to-transparent blur-xl"
        animate={{ opacity: [mistOpacity * 0.4, mistOpacity * 0.7, mistOpacity * 0.4] }}
        transition={{ duration: 5, repeat: Infinity }}
      />

      {/* Alien flowers / fungi accent */}
      {growth > 60 && (
        <>
          <motion.div
            className="absolute bottom-[22%] left-[22%] h-3 w-3 rounded-full bg-fuchsia-500/60 blur-[1px]"
            animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <motion.div
            className="absolute bottom-[24%] right-[25%] h-2 w-2 rounded-full bg-cyan-400/50 blur-[1px]"
            animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 5, repeat: Infinity, delay: 1 }}
          />
        </>
      )}

      {/* Agent sprites */}
      {agents.map((a, i) => (
        <div
          key={a.id}
          className="absolute z-[5]"
          style={{ bottom: '26%', left: `${22 + i * 20}%` }}
        >
          <AgentSprite
            role={a.role}
            pose={mapActivityToPose(a.activityStatus)}
            size={36}
          />
        </div>
      ))}
    </div>
  );
}

/* ─── Med Bay ─────────────────────────────────────── */

function MedBayEnv({ state, agents }: { state: Record<string, number>; agents: AgentSummaryDto[] }) {
  const supply = state.supplyLevel ?? 50;
  const sanitation = state.sanitation ?? 50;
  const queue = state.patientQueue ?? 0;
  const sanTier = healthTier(sanitation);
  const cleanGlow = sanTier === 'excellent' ? 0.3 : sanTier === 'good' ? 0.2 : 0.08;

  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#081820] via-[#051218] to-[#030a10]">
      {/* Ambient clean glow */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-cyan-500/[0.04] to-transparent"
        style={{ opacity: cleanGlow * 3 }}
      />

      {/* Treatment pod */}
      <InteractableObject
        label="Stasis Pod"
        value={queue}
        hint={queue > 0 ? `${queue} in queue` : 'Empty'}
        glowColor="rgba(34,211,238,0.3)"
        className="absolute bottom-[15%] left-[10%] w-[45%]"
      >
        <div className="relative aspect-[5/2] rounded-xl border border-sky-500/25 bg-gradient-to-b from-slate-900/90 to-slate-950/95 shadow-[inset_0_0_24px_rgba(56,189,248,0.08)]">
          <motion.div
            className="absolute inset-2 rounded-lg bg-sky-500/8"
            animate={{ opacity: [0.1, 0.3, 0.1] }}
            transition={{ duration: 3, repeat: Infinity }}
          />
          {queue > 0 && (
            <motion.div
              className="absolute inset-3 rounded-lg border border-sky-400/20"
              animate={{ borderColor: ['rgba(56,189,248,0.15)', 'rgba(56,189,248,0.35)', 'rgba(56,189,248,0.15)'] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          )}
          <span className="absolute bottom-1.5 left-2 font-mono text-[7px] uppercase tracking-widest text-sky-300/50">
            stasis pod
          </span>
        </div>
      </InteractableObject>

      {/* Monitors */}
      <div className="absolute right-[8%] top-[8%] flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <InteractableObject
            key={`mon-${i}`}
            label={['Vitals', 'Diagnostics', 'Supply'][i]}
            value={[queue, Math.round(sanitation), Math.round(supply)][i]}
            unit={i > 0 ? '%' : ''}
            glowColor="rgba(34,211,238,0.3)"
            className="w-10"
          >
            <motion.div
              className="h-8 w-10 rounded border border-cyan-500/35 bg-cyan-950/50"
              animate={{
                boxShadow: [
                  '0 0 6px rgba(34,211,238,0.2)',
                  '0 0 14px rgba(34,211,238,0.45)',
                  '0 0 6px rgba(34,211,238,0.2)',
                ],
              }}
              transition={{ duration: 2 + i * 0.4, repeat: Infinity, delay: i * 0.2 }}
            >
              <div className="mx-auto mt-1.5 h-0.5 w-6 rounded bg-cyan-400/40" />
              <div className="mx-auto mt-1 h-0.5 w-4 rounded bg-cyan-400/25" />
            </motion.div>
          </InteractableObject>
        ))}
      </div>

      {/* Heartbeat line */}
      <motion.svg
        className="pointer-events-none absolute bottom-[35%] left-[8%] right-[8%] h-10 opacity-60"
        viewBox="0 0 200 40" preserveAspectRatio="xMidYMid meet"
      >
        <path
          d="M0 20 L20 20 L30 8 L45 32 L60 12 L80 28 L100 20 L120 22 L140 6 L160 30 L180 18 L200 20"
          fill="none" stroke="rgb(34 211 238 / 0.5)" strokeWidth="1"
        />
        <motion.path
          d="M0 20 L20 20 L30 8 L45 32 L60 12 L80 28 L100 20 L120 22 L140 6 L160 30 L180 18 L200 20"
          fill="none" stroke="rgb(125 211 252 / 0.85)" strokeWidth="1.2"
          strokeDasharray="30 200"
          animate={{ strokeDashoffset: [0, -230] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }}
        />
      </motion.svg>

      {/* Medicine shelf */}
      <InteractableObject
        label="Medicine Shelf"
        value={Math.round(supply)}
        unit="%"
        hint={supply < 30 ? 'Low stock!' : 'Stocked'}
        glowColor="rgba(34,211,238,0.2)"
        className="absolute left-[62%] top-[40%] w-[28%]"
      >
        <div className="flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-5 w-3 rounded-sm border border-slate-700/60"
              style={{
                background: i < Math.ceil(supply / 25)
                  ? 'linear-gradient(to top, rgba(34,211,238,0.3), rgba(34,211,238,0.1))'
                  : 'rgba(30,41,59,0.4)',
              }}
            />
          ))}
        </div>
      </InteractableObject>

      {/* Scanner glow */}
      <motion.div
        className="pointer-events-none absolute left-[20%] top-[10%] h-[80%] w-0.5 bg-gradient-to-b from-transparent via-cyan-400/30 to-transparent"
        animate={{ x: [0, 100, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Agents */}
      {agents.map((a, i) => (
        <div key={a.id} className="absolute z-[5]" style={{ bottom: '20%', left: `${60 + i * 16}%` }}>
          <AgentSprite role={a.role} pose={mapActivityToPose(a.activityStatus)} size={34} />
        </div>
      ))}
    </div>
  );
}

/* ─── Workshop / Science Lab ─────────────────────────────────────── */

function WorkshopEnv({ state, agents }: { state: Record<string, number>; agents: AgentSummaryDto[] }) {
  const machine = state.machineCondition ?? 50;
  const stability = state.experimentStability ?? 50;
  const power = state.powerUsage ?? 50;
  const sparkCount = machine < 40 ? 6 : machine < 60 ? 3 : 1;

  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#14111d] via-[#0c0a12] to-[#08070c]">
      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: 'linear-gradient(rgba(251,191,36,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.2) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />

      {/* Reactor / experiment chamber */}
      <InteractableObject
        label="Reactor Core"
        value={Math.round(stability)}
        unit="%"
        hint={`Power draw ${Math.round(power)}%`}
        glowColor="rgba(251,191,36,0.3)"
        className="absolute left-[5%] top-[10%] w-[30%]"
      >
        <div className="relative aspect-square rounded-lg border border-amber-600/30 bg-amber-950/30">
          <motion.div
            className="absolute inset-2 rounded-md border border-amber-500/20 bg-amber-500/5"
            animate={{ opacity: [0.3, 0.7, 0.3], boxShadow: ['0 0 10px rgba(251,191,36,0.1)', '0 0 20px rgba(251,191,36,0.25)', '0 0 10px rgba(251,191,36,0.1)'] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />
          <motion.div
            className="absolute inset-0 m-auto h-4 w-4 rounded-full bg-amber-400/40"
            animate={{ scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </div>
      </InteractableObject>

      {/* Terminal screens */}
      {[0, 1, 2].map((i) => (
        <InteractableObject
          key={`term-${i}`}
          label={['Terminal A', 'Terminal B', 'Terminal C'][i]}
          value={i === 0 ? Math.round(machine) : i === 1 ? Math.round(stability) : Math.round(power)}
          unit="%"
          glowColor="rgba(251,191,36,0.25)"
          className="absolute"
          style={{ top: `${10 + i * 8}%`, right: `${8 + i * 14}%`, width: '16%' }}
        >
          <motion.div
            className="h-6 rounded border border-amber-600/35 bg-amber-950/35"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.8 + i * 0.5, repeat: Infinity, delay: i * 0.3 }}
          >
            <div className="mx-1 mt-1.5 flex gap-0.5">
              <div className="h-0.5 w-3 rounded bg-amber-400/50" />
              <div className="h-0.5 w-2 rounded bg-amber-400/30" />
            </div>
          </motion.div>
        </InteractableObject>
      ))}

      {/* Workbench */}
      <InteractableObject
        label="Workbench"
        value={Math.round(machine)}
        unit="%"
        hint="Machine condition"
        glowColor="rgba(251,191,36,0.3)"
        className="absolute bottom-[16%] left-[35%] w-[40%]"
      >
        <div className="h-5 rounded-t border border-b-0 border-amber-800/40 bg-gradient-to-b from-amber-900/40 to-amber-950/60" />
        <div className="h-2 rounded-b border border-t-0 border-amber-900/30 bg-amber-950/70" />
      </InteractableObject>

      {/* Cables */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M35 10 Q30 30 40 50 Q50 60 45 80" fill="none" stroke="rgba(251,191,36,0.12)" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
        <path d="M70 5 Q75 25 65 45 Q60 55 70 75" fill="none" stroke="rgba(251,191,36,0.1)" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
      </svg>

      {/* Sparks */}
      {Array.from({ length: sparkCount }, (_, i) => (
        <motion.div
          key={`spark-${i}`}
          className="absolute h-1 w-1 rounded-full bg-amber-300"
          style={{ left: `${20 + i * 12}%`, top: `${35 + (i % 3) * 12}%` }}
          animate={{ opacity: [0, 1, 0], scale: [0.5, 1.3, 0.5] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.6 }}
        />
      ))}

      {/* Battery packs */}
      <div className="absolute bottom-[8%] right-[8%] flex gap-1 opacity-70">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-4 w-2.5 rounded-sm border border-amber-700/40 bg-gradient-to-t from-amber-600/20 to-transparent" />
        ))}
      </div>

      {/* Horizontal guide line */}
      <div className="absolute bottom-[14%] left-[5%] right-[5%] h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />

      {/* Agents */}
      {agents.map((a, i) => (
        <div key={a.id} className="absolute z-[5]" style={{ bottom: '22%', left: `${18 + i * 20}%` }}>
          <AgentSprite role={a.role} pose={mapActivityToPose(a.activityStatus)} size={34} />
        </div>
      ))}
    </div>
  );
}

/* ─── Lounge / Rec Room ─────────────────────────────────────── */

function LoungeEnv({ state, agents }: { state: Record<string, number>; agents: AgentSummaryDto[] }) {
  const mess = state.messLevel ?? 3;
  const smoke = state.smokeLevel ?? 2;
  const morale = state.moraleDrift ?? 0;
  const smokeOpacity = Math.min(smoke / 8, 0.5);
  const clutter = Math.min(mess / 10, 1);

  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#1a1018] via-[#120d14] to-[#0a080c]">
      {/* Warm ambient glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-900/[0.06] via-transparent to-violet-900/[0.04]" />

      {/* Arcade cabinet */}
      <InteractableObject
        label="Arcade Machine"
        hint={morale > 0 ? 'Boosting morale' : 'Idle'}
        glowColor="rgba(167,139,250,0.3)"
        className="absolute right-[8%] top-[8%] w-[32%]"
      >
        <motion.div
          className="aspect-[4/3] rounded-md border-[3px] border-amber-950/80 bg-slate-950"
          animate={{ filter: ['brightness(1)', 'brightness(1.2)', 'brightness(0.9)', 'brightness(1)'] }}
          transition={{ duration: 2.5, repeat: Infinity }}
        >
          <div className="absolute inset-1 bg-gradient-to-br from-violet-900/50 to-indigo-950/80" />
          <span className="absolute bottom-1 left-2 font-mono text-[6px] text-amber-200/50">
            HIGH SCORE
          </span>
          <motion.div
            className="absolute right-2 top-1 h-1 w-1 rounded-full bg-red-500"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </motion.div>
      </InteractableObject>

      {/* Couch */}
      <InteractableObject
        label="Couch"
        hint={agents.find((a) => a.role === 'SLACKER') ? 'Occupied by Teeze' : 'Empty'}
        glowColor="rgba(167,139,250,0.2)"
        className="absolute bottom-[18%] left-[8%] w-[50%]"
      >
        <div className="relative">
          <div className="h-5 rounded-lg bg-gradient-to-r from-violet-900/60 via-purple-800/50 to-violet-900/60 shadow-inner" />
          <div className="h-8 rounded-b-lg border border-t-0 border-violet-800/30 bg-gradient-to-b from-violet-900/40 to-purple-950/60" />
          {/* Cushions */}
          <div className="absolute left-1 top-0.5 h-4 w-6 rounded bg-violet-800/30" />
          <div className="absolute right-1 top-0.5 h-4 w-6 rounded bg-violet-800/25" />
        </div>
      </InteractableObject>

      {/* Ashtray */}
      <InteractableObject
        label="Ashtray"
        value={Math.round(smoke)}
        hint={smoke > 5 ? 'Hazy' : 'Mild'}
        glowColor="rgba(120,113,108,0.3)"
        className="absolute bottom-[28%] left-[62%] w-[8%]"
      >
        <div className="mx-auto h-2 w-6 rounded-full border border-stone-600/40 bg-stone-800/60" />
      </InteractableObject>

      {/* Smoke wisps */}
      {Array.from({ length: Math.ceil(smoke / 2) }, (_, i) => (
        <motion.div
          key={`smoke-${i}`}
          className="pointer-events-none absolute rounded-full bg-gradient-to-t from-stone-500/15 to-transparent blur-lg"
          style={{
            width: 30 + i * 10,
            height: 40 + i * 12,
            right: `${15 + i * 12}%`,
            bottom: '25%',
          }}
          animate={{ y: [0, -25, 0], opacity: [0.15, smokeOpacity, 0.15], scale: [1, 1.15, 1] }}
          transition={{ duration: 5 + i, repeat: Infinity, delay: i * 0.8 }}
        />
      ))}

      {/* Snack clutter */}
      {clutter > 0.3 && (
        <div className="absolute bottom-[10%] left-[6%] flex gap-1" style={{ opacity: clutter }}>
          {Array.from({ length: Math.ceil(mess) }, (_, i) => (
            <div
              key={i}
              className="h-1.5 rounded-sm bg-stone-600/50"
              style={{ width: 4 + (i % 3) * 2 }}
            />
          ))}
        </div>
      )}

      {/* Posters */}
      <div className="absolute left-[4%] top-[10%] h-8 w-6 rounded-sm border border-fuchsia-900/30 bg-gradient-to-b from-fuchsia-900/20 to-fuchsia-950/30">
        <div className="mx-auto mt-1.5 h-1 w-3 rounded bg-fuchsia-500/25" />
      </div>
      <div className="absolute left-[18%] top-[6%] h-6 w-8 rounded-sm border border-amber-900/25 bg-gradient-to-b from-amber-900/15 to-amber-950/25" />

      {/* Dim warm light source */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-0 h-8 w-[60%] -translate-x-1/2 rounded-b-full bg-amber-500/[0.06] blur-xl"
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 4, repeat: Infinity }}
      />

      {/* Agents */}
      {agents.map((a, i) => (
        <div key={a.id} className="absolute z-[5]" style={{ bottom: '24%', left: `${15 + i * 18}%` }}>
          <AgentSprite role={a.role} pose={mapActivityToPose(a.activityStatus)} size={34} />
        </div>
      ))}
    </div>
  );
}
