'use client';

import { AnimatePresence, motion } from 'framer-motion';
import type { RoomDto } from '@bubies/shared';
import type { RoomName } from '@bubies/shared';
import { formatStatLine, parseRoomNumbers } from '../../lib/room-display';

type Props = {
  room: RoomDto | null;
  onClose: () => void;
};

export function RoomInspector({ room, onClose }: Props) {
  const nums = room ? parseRoomNumbers(room) : {};
  const lines = room
    ? formatStatLine(room.name as RoomName, nums)
    : [];

  return (
    <AnimatePresence>
      {room && (
        <motion.div
          className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal
            aria-labelledby="room-inspector-title"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="max-h-[85vh] w-full max-w-lg cursor-default overflow-y-auto rounded-2xl border border-amber-500/25 bg-slate-950/95 p-6 shadow-2xl shadow-amber-950/50 backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-500/80">
                  Room inspection
                </p>
                <h2
                  id="room-inspector-title"
                  className="mt-1 text-2xl font-semibold text-amber-50"
                >
                  {room.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/10"
              >
                Close
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              {room.description}
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {Object.entries(nums).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                >
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    {k.replace(/([A-Z])/g, ' $1').trim()}
                  </p>
                  <p className="mt-1 font-mono text-lg text-sky-200">
                    {typeof v === 'number' && Math.abs(v) <= 100 && v % 1 !== 0
                      ? v.toFixed(1)
                      : String(Math.round(v))}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Summary: {lines.join(' · ') || 'No telemetry.'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
