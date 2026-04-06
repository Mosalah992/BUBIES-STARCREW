'use client';

import { useStationRuntime } from './StationRuntimeContext';
import { AgentCard } from './AgentCard';

export function AgentDock() {
  const { bundle, focusedAgentId, setFocusedAgentId, setFocusedRoomId } =
    useStationRuntime();

  const agents = bundle?.agents ?? [];

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {agents.map((a) => (
        <AgentCard
          key={a.id}
          agent={a}
          focused={focusedAgentId === a.id}
          onFocus={() => {
            setFocusedAgentId(a.id);
            setFocusedRoomId(null);
          }}
        />
      ))}
    </div>
  );
}
