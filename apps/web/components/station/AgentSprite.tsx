'use client';

import { motion } from 'framer-motion';
import type { AgentRoleDto } from '@bubies/shared';

type Props = {
  role: AgentRoleDto;
  pose: string;
  size?: number;
  className?: string;
};

export function AgentSprite({ role, pose, size = 64, className = '' }: Props) {
  return (
    <motion.div
      className={`pointer-events-none relative ${className}`}
      style={{ width: size, height: size * 1.3 }}
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg
        viewBox="0 0 48 62"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-lg"
      >
        {renderCharacter(role, pose)}
      </svg>
    </motion.div>
  );
}

function renderCharacter(role: AgentRoleDto, pose: string) {
  switch (role) {
    case 'GARDENER':  return <SumayaSprite pose={pose} />;
    case 'DOCTOR':    return <MinxSprite pose={pose} />;
    case 'TECHNICIAN': return <LilhadeSprite pose={pose} />;
    case 'SLACKER':   return <TeezeSprite pose={pose} />;
  }
}

function SumayaSprite({ pose }: { pose: string }) {
  const isWorking = ['watering', 'kneeling', 'carrying', 'inspecting'].includes(pose);
  const armAngle = pose === 'watering' ? -35 : pose === 'carrying' ? -15 : pose === 'kneeling' ? 20 : 0;
  const bodyTilt = pose === 'kneeling' ? 4 : 0;

  return (
    <g transform={`rotate(${bodyTilt} 24 31)`}>
      {/* Shadow */}
      <ellipse cx="24" cy="59" rx="10" ry="2.5" fill="black" opacity="0.25" />

      {/* Body */}
      <rect x="17" y="28" width="14" height="18" rx="4" fill="#166534" />
      <rect x="18" y="28" width="12" height="10" rx="3" fill="#15803d" />

      {/* Apron */}
      <path d="M19 34 L29 34 L28 46 L20 46 Z" fill="#86efac" opacity="0.5" />

      {/* Left arm */}
      <g transform={`rotate(${armAngle} 17 30)`}>
        <rect x="11" y="29" width="6" height="12" rx="3" fill="#15803d" />
        <circle cx="14" cy="42" r="3" fill="#d4a574" />
        {pose === 'watering' && (
          <g>
            <rect x="10" y="39" width="8" height="5" rx="1.5" fill="#6b7280" />
            <line x1="11" y1="44" x2="9" y2="48" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.6" />
            <line x1="14" y1="44" x2="13" y2="49" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.5" />
            <line x1="17" y1="44" x2="16" y2="47" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.4" />
          </g>
        )}
      </g>

      {/* Right arm */}
      <g transform={`rotate(${-armAngle * 0.5} 31 30)`}>
        <rect x="31" y="29" width="6" height="12" rx="3" fill="#15803d" />
        <circle cx="34" cy="42" r="3" fill="#d4a574" />
      </g>

      {/* Head */}
      <circle cx="24" cy="20" r="10" fill="#d4a574" />

      {/* Hair / Bandana */}
      <path d="M14 17 Q17 8 24 8 Q31 8 34 17 L33 19 Q30 12 24 12 Q18 12 15 19 Z" fill="#16a34a" />
      <path d="M14 17 L34 17 L33 19 L15 19 Z" fill="#22c55e" />

      {/* Face */}
      <circle cx="20.5" cy="20" r="1.3" fill="#292524" />
      <circle cx="27.5" cy="20" r="1.3" fill="#292524" />
      <path d={isWorking ? "M21 24 Q24 26 27 24" : "M21 24 Q24 27 27 24"} stroke="#292524" strokeWidth="0.8" fill="none" strokeLinecap="round" />

      {/* Legs */}
      {pose === 'kneeling' ? (
        <>
          <rect x="18" y="46" width="5" height="8" rx="2" fill="#1e3a5f" transform="rotate(-20 20.5 46)" />
          <rect x="25" y="46" width="5" height="8" rx="2" fill="#1e3a5f" transform="rotate(20 27.5 46)" />
        </>
      ) : (
        <>
          <rect x="18" y="46" width="5" height="10" rx="2" fill="#1e3a5f" />
          <rect x="25" y="46" width="5" height="10" rx="2" fill="#1e3a5f" />
          <rect x="17" y="54" width="6" height="3" rx="1.5" fill="#78350f" />
          <rect x="25" y="54" width="6" height="3" rx="1.5" fill="#78350f" />
        </>
      )}
    </g>
  );
}

function MinxSprite({ pose }: { pose: string }) {
  const isActive = ['scanning', 'treating', 'monitoring'].includes(pose);
  const leftArmRaise = pose === 'scanning' ? -40 : pose === 'treating' ? -25 : 0;

  return (
    <g>
      <ellipse cx="24" cy="59" rx="10" ry="2.5" fill="black" opacity="0.25" />

      {/* Body – lab coat */}
      <rect x="16" y="28" width="16" height="20" rx="4" fill="#e2e8f0" />
      <rect x="17" y="28" width="14" height="12" rx="3" fill="#f8fafc" />
      <line x1="24" y1="30" x2="24" y2="48" stroke="#cbd5e1" strokeWidth="0.5" />

      {/* Left arm */}
      <g transform={`rotate(${leftArmRaise} 16 30)`}>
        <rect x="10" y="29" width="6" height="12" rx="3" fill="#e2e8f0" />
        <circle cx="13" cy="42" r="2.8" fill="#c4a882" />
        {pose === 'scanning' && (
          <rect x="9" y="37" width="8" height="3" rx="1" fill="#22d3ee" opacity="0.8" />
        )}
      </g>

      {/* Right arm */}
      <g transform={`rotate(${isActive ? 10 : 0} 32 30)`}>
        <rect x="32" y="29" width="6" height="12" rx="3" fill="#e2e8f0" />
        <circle cx="35" cy="42" r="2.8" fill="#c4a882" />
        {pose === 'monitoring' && (
          <rect x="33" y="38" width="6" height="4" rx="1" fill="#334155" />
        )}
      </g>

      {/* Head */}
      <circle cx="24" cy="20" r="10" fill="#c4a882" />

      {/* Hair */}
      <path d="M14 18 Q15 7 24 7 Q33 7 34 18 L33 16 Q30 10 24 10 Q18 10 15 16 Z" fill="#1e293b" />

      {/* Medical visor */}
      <rect x="15" y="14" width="18" height="3" rx="1.5" fill="#0ea5e9" opacity="0.6" />
      <rect x="16" y="15" width="4" height="1" rx="0.5" fill="#7dd3fc" opacity="0.8" />

      {/* Face */}
      <circle cx="20.5" cy="20" r="1.2" fill="#1e293b" />
      <circle cx="27.5" cy="20" r="1.2" fill="#1e293b" />
      <path d={isActive ? "M22 24 L26 24" : "M22 24 Q24 25.5 26 24"} stroke="#1e293b" strokeWidth="0.7" fill="none" strokeLinecap="round" />

      {/* Stethoscope */}
      <path d="M20 28 Q18 32 20 36" stroke="#94a3b8" strokeWidth="0.8" fill="none" />
      <circle cx="20" cy="36" r="1.5" fill="#64748b" />

      {/* Legs */}
      <rect x="18" y="48" width="5" height="9" rx="2" fill="#0c4a6e" />
      <rect x="25" y="48" width="5" height="9" rx="2" fill="#0c4a6e" />
      <rect x="17" y="55" width="6" height="3" rx="1.5" fill="#f8fafc" />
      <rect x="25" y="55" width="6" height="3" rx="1.5" fill="#f8fafc" />
    </g>
  );
}

function LilhadeSprite({ pose }: { pose: string }) {
  const isWelding = pose === 'welding';
  const atTerminal = pose === 'terminal';
  const armAngle = isWelding ? -45 : atTerminal ? -20 : pose === 'tooling' ? -30 : 0;

  return (
    <g>
      <ellipse cx="24" cy="59" rx="10" ry="2.5" fill="black" opacity="0.25" />

      {/* Body – jumpsuit */}
      <rect x="17" y="28" width="14" height="19" rx="4" fill="#92400e" />
      <rect x="18" y="28" width="12" height="10" rx="3" fill="#b45309" />

      {/* Tool belt */}
      <rect x="16" y="38" width="16" height="3" rx="1" fill="#78350f" />
      <rect x="18" y="38" width="2" height="5" rx="0.5" fill="#6b7280" />
      <rect x="28" y="38" width="2" height="5" rx="0.5" fill="#6b7280" />

      {/* Left arm */}
      <g transform={`rotate(${armAngle} 17 30)`}>
        <rect x="11" y="29" width="6" height="12" rx="3" fill="#b45309" />
        <circle cx="14" cy="42" r="2.8" fill="#a0845e" />
        {isWelding && (
          <g>
            <rect x="10" y="39" width="3" height="8" rx="1" fill="#4b5563" />
            <circle cx="11.5" cy="39" r="2" fill="#fbbf24" opacity="0.8" />
            <circle cx="11.5" cy="39" r="4" fill="#fbbf24" opacity="0.2" />
          </g>
        )}
      </g>

      {/* Right arm */}
      <g transform={`rotate(${atTerminal ? 15 : 0} 31 30)`}>
        <rect x="31" y="29" width="6" height="12" rx="3" fill="#b45309" />
        <circle cx="34" cy="42" r="2.8" fill="#a0845e" />
      </g>

      {/* Head */}
      <circle cx="24" cy="20" r="10" fill="#a0845e" />

      {/* Hair – short spiky */}
      <path d="M15 17 Q16 8 24 7 Q32 8 33 17 L32 14 Q29 9 24 9 Q19 9 16 14 Z" fill="#374151" />

      {/* Goggles */}
      <rect x="14" y="14" width="20" height="5" rx="2.5" fill="#f59e0b" opacity="0.75" />
      <circle cx="20" cy="16.5" r="3.5" fill="none" stroke="#d97706" strokeWidth="1" />
      <circle cx="28" cy="16.5" r="3.5" fill="none" stroke="#d97706" strokeWidth="1" />
      <circle cx="20" cy="16.5" r="2.5" fill="#fef3c7" opacity="0.4" />
      <circle cx="28" cy="16.5" r="2.5" fill="#fef3c7" opacity="0.4" />

      {/* Face */}
      <circle cx="20.5" cy="21.5" r="1.2" fill="#292524" />
      <circle cx="27.5" cy="21.5" r="1.2" fill="#292524" />
      <path d="M22 25 Q24 26 26 25" stroke="#292524" strokeWidth="0.7" fill="none" strokeLinecap="round" />

      {/* Legs */}
      <rect x="18" y="47" width="5" height="9" rx="2" fill="#78350f" />
      <rect x="25" y="47" width="5" height="9" rx="2" fill="#78350f" />
      <rect x="17" y="54" width="6" height="3" rx="1.5" fill="#451a03" />
      <rect x="25" y="54" width="6" height="3" rx="1.5" fill="#451a03" />
    </g>
  );
}

function TeezeSprite({ pose }: { pose: string }) {
  const isSitting = ['sitting', 'gaming', 'lounging'].includes(pose);
  const isSmoking = pose === 'smoking';
  const bodyY = isSitting ? 32 : 28;
  const bodyH = isSitting ? 14 : 19;

  return (
    <g>
      <ellipse cx="24" cy="59" rx="10" ry="2.5" fill="black" opacity="0.25" />

      {/* Body – hoodie */}
      <rect x="16" y={bodyY} width="16" height={bodyH} rx="5" fill="#6d28d9" />
      <rect x="17" y={bodyY} width="14" height={bodyH * 0.6} rx="4" fill="#7c3aed" />

      {/* Hood shape */}
      <path d="M17 28 Q17 25 20 24 L28 24 Q31 25 31 28" fill="#6d28d9" />

      {/* Left arm */}
      <g transform={`rotate(${isSitting ? 25 : isSmoking ? -20 : 0} 16 ${bodyY + 2})`}>
        <rect x="10" y={bodyY + 1} width="6" height="11" rx="3" fill="#7c3aed" />
        <circle cx="13" cy={bodyY + 13} r="2.8" fill="#d4a574" />
        {isSmoking && (
          <g>
            <rect x="11" y={bodyY + 10} width="6" height="1.5" rx="0.5" fill="#9ca3af" />
            <circle cx="17" y={bodyY + 10} r="1" fill="#f97316" opacity="0.6" />
          </g>
        )}
      </g>

      {/* Right arm */}
      <g transform={`rotate(${pose === 'gaming' ? -25 : isSitting ? 20 : 0} 32 ${bodyY + 2})`}>
        <rect x="32" y={bodyY + 1} width="6" height="11" rx="3" fill="#7c3aed" />
        <circle cx="35" cy={bodyY + 13} r="2.8" fill="#d4a574" />
        {pose === 'gaming' && (
          <rect x="33" y={bodyY + 10} width="6" height="3" rx="1" fill="#4b5563" />
        )}
      </g>

      {/* Head */}
      <circle cx="24" cy="18" r="10" fill="#d4a574" />

      {/* Messy hair */}
      <path d="M14 15 Q15 5 24 5 Q33 5 34 15 L33 12 Q30 7 24 6 Q18 7 15 12 Z" fill="#581c87" />
      <path d="M16 12 L14 9" stroke="#581c87" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M32 12 L34 9" stroke="#581c87" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20 8 L19 5" stroke="#581c87" strokeWidth="1.2" strokeLinecap="round" />

      {/* Face */}
      <ellipse cx="20.5" cy="18.5" rx="1.3" ry="0.8" fill="#292524" />
      <ellipse cx="27.5" cy="18.5" rx="1.3" ry="0.8" fill="#292524" />
      {isSitting || pose === 'lounging' ? (
        <path d="M22 22 Q24 23 26 22" stroke="#292524" strokeWidth="0.7" fill="none" strokeLinecap="round" />
      ) : (
        <circle cx="24" cy="22.5" r="1.5" fill="#292524" opacity="0.6" />
      )}

      {/* Legs */}
      {isSitting ? (
        <>
          <rect x="17" y="46" width="5" height="7" rx="2" fill="#312e81" transform="rotate(-25 19.5 46)" />
          <rect x="26" y="46" width="5" height="7" rx="2" fill="#312e81" transform="rotate(25 28.5 46)" />
        </>
      ) : (
        <>
          <rect x="18" y="47" width="5" height="9" rx="2" fill="#312e81" />
          <rect x="25" y="47" width="5" height="9" rx="2" fill="#312e81" />
          <rect x="17" y="54" width="6" height="3" rx="1.5" fill="#1e1b4b" />
          <rect x="25" y="54" width="6" height="3" rx="1.5" fill="#1e1b4b" />
        </>
      )}
    </g>
  );
}
