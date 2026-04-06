'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useRef, useCallback, type ReactNode } from 'react';

type Props = {
  label: string;
  value?: string | number;
  unit?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  glowColor?: string;
};

export function InteractableObject({
  label,
  value,
  unit,
  hint,
  children,
  className = '',
  style: styleProp,
  glowColor = 'rgba(251,191,36,0.25)',
}: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const toggle = useCallback(() => setOpen((p) => !p), []);

  return (
    <div ref={ref} className={`group relative ${className}`} style={styleProp}>
      <button
        type="button"
        onClick={toggle}
        className="relative block w-full cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
        style={{
          filter: open ? `drop-shadow(0 0 6px ${glowColor})` : undefined,
        }}
      >
        <div className="pointer-events-none absolute inset-0 rounded-lg border border-white/0 transition-colors duration-200 group-hover:border-white/20" />
        {children}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap"
          >
            <div className="glass-panel-strong rounded-xl px-3 py-2 text-center shadow-xl">
              <p className="text-[9px] font-medium uppercase tracking-[0.15em] text-amber-500/80">
                {label}
              </p>
              {value != null && (
                <p className="mt-0.5 font-mono text-sm font-semibold text-sky-100">
                  {typeof value === 'number' ? Math.round(value) : value}
                  {unit && (
                    <span className="ml-0.5 text-[10px] font-normal text-sky-300/60">
                      {unit}
                    </span>
                  )}
                </p>
              )}
              {hint && (
                <p className="mt-0.5 text-[10px] text-slate-400">{hint}</p>
              )}
              <div className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-white/10 bg-[rgba(10,15,30,0.88)]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
