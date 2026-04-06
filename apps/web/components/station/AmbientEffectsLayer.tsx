'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';

export function AmbientEffectsLayer() {
  const stars = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i,
        x: (i * 17 + 13) % 100,
        y: (i * 23 + 7) % 100,
        d: 1 + (i % 4),
        delay: (i % 12) * 0.2,
        dur: 2.5 + (i % 6),
      })),
    [],
  );

  const dust = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        x: (i * 29 + 5) % 100,
        y: (i * 37 + 15) % 100,
        size: 2 + (i % 3) * 2,
        dur: 8 + i * 2,
        delay: i * 0.6,
      })),
    [],
  );

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden
    >
      {/* Deep space gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_130%_90%_at_50%_18%,#151f35_0%,#0a0f1a_40%,#04060a_100%)]" />

      {/* Nebula accents */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_80%,rgba(56,189,248,0.04)_0%,transparent_40%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_25%,rgba(167,139,250,0.035)_0%,transparent_35%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_90%,rgba(251,191,36,0.02)_0%,transparent_30%)]" />

      {/* Starfield */}
      {stars.map((s) => (
        <motion.span
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.d,
            height: s.d,
          }}
          animate={{ opacity: [0.15, 0.55, 0.15] }}
          transition={{
            duration: s.dur,
            repeat: Infinity,
            delay: s.delay,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Drifting dust motes */}
      {dust.map((d) => (
        <motion.span
          key={`dust-${d.id}`}
          className="absolute rounded-full bg-slate-400/20"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: d.size,
            height: d.size,
          }}
          animate={{
            x: [0, 15, -10, 0],
            y: [0, -8, 5, 0],
            opacity: [0.08, 0.2, 0.08],
          }}
          transition={{
            duration: d.dur,
            repeat: Infinity,
            delay: d.delay,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.5)_100%)]" />
    </div>
  );
}
