'use client';

import { StationRuntimeProvider } from './StationRuntimeContext';
import { StationScene } from './StationScene';

export function MainStationPage() {
  return (
    <StationRuntimeProvider>
      <StationScene />
    </StationRuntimeProvider>
  );
}
