'use client';

import { useStationRuntime } from './StationRuntimeContext';
import { AmbientEffectsLayer } from './AmbientEffectsLayer';
import { TopStatusBar } from './TopStatusBar';
import { RoomPanel } from './RoomPanel';
import { AgentDock } from './AgentDock';
import { ControlBar } from './ControlBar';
import { EventFeed } from './EventFeed';
import { RoomInspector } from './RoomInspector';
import { AgentInspector } from './AgentInspector';
import { DevDrawer } from './DevDrawer';

export function StationScene() {
  const {
    bundle,
    loading,
    error,
    focusedRoomId,
    setFocusedRoomId,
    setFocusedAgentId,
  } = useStationRuntime();

  const rooms = [...(bundle?.rooms ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const agents = bundle?.agents ?? [];
  const inspectRoom = rooms.find((r) => r.id === focusedRoomId) ?? null;

  return (
    <div className="relative h-dvh overflow-hidden bg-[#04060a]">
      <AmbientEffectsLayer />
      <TopStatusBar />

      {/* Room grid — fills the viewport between top bar and bottom HUD */}
      <main className="relative z-10 grid h-[calc(100dvh-48px-64px)] grid-cols-2 grid-rows-2 gap-[2px] pt-12">
        {loading && !bundle && (
          <div className="col-span-2 row-span-2 flex items-center justify-center">
            <p className="animate-pulse text-sm text-slate-500">
              Establishing habitat uplink…
            </p>
          </div>
        )}

        {error && !bundle && (
          <div className="col-span-2 row-span-2 flex items-center justify-center p-8">
            <div className="rounded-2xl border border-rose-500/30 bg-rose-950/40 p-8 text-center text-rose-200">
              <p className="font-medium">Could not reach the station.</p>
              <p className="mt-2 text-sm text-rose-300/80">{error}</p>
            </div>
          </div>
        )}

        {bundle &&
          rooms.map((room) => (
            <RoomPanel
              key={room.id}
              room={room}
              selected={focusedRoomId === room.id}
              agents={agents.filter((a) => a.currentRoomId === room.id)}
              onSelect={() => {
                setFocusedRoomId(room.id);
                setFocusedAgentId(null);
              }}
            />
          ))}
      </main>

      {/* Bottom HUD strip */}
      {bundle && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center gap-2 border-t border-white/[0.06] bg-[rgba(8,10,18,0.92)] px-3 backdrop-blur-md">
          <EventFeed />
          <div className="mx-auto" />
          <AgentDock />
          <ControlBar />
        </div>
      )}

      <RoomInspector
        room={inspectRoom}
        onClose={() => setFocusedRoomId(null)}
      />
      <AgentInspector />
      <DevDrawer />
    </div>
  );
}
