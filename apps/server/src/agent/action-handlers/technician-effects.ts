import type { RoomEffectContext, RoomEffectHandlerResult } from './types.js';

function lab(ctx: RoomEffectContext): RoomEffectHandlerResult {
  const r = ctx.roll();
  const st = ctx.roomState;
  const machine = st.machineCondition ?? 70;
  const stability = st.experimentStability ?? 70;
  const power = st.powerUsage ?? 50;
  const parts = st.partStock ?? 50;

  switch (ctx.decision.action) {
    case 'inspect_machinery': {
      const ok = r < 0.84;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok
          ? `Bench diagnostics nominal; machine condition ~${Math.round(machine)}.`
          : 'Intermittent vibration — logged for trend watch.',
        activityStatus: 'walking inspections',
        roomDelta: ok ? { machineCondition: 2 } : { machineCondition: -1, powerUsage: 3 },
      };
    }
    case 'repair_system': {
      const ok = r < 0.68;
      return {
        outcome: ok ? 'SUCCESS' : r < 0.9 ? 'PARTIAL' : 'FAIL',
        summary: ok
          ? 'Replaced worn bushing — torque back in band.'
          : r < 0.9
            ? 'Patch holds; schedule hard swap later.'
            : 'Wrong torque spec — had to back out bolts.',
        activityStatus: ok ? 'wiping hands' : 'undoing a whoops',
        roomDelta: {
          machineCondition: ok ? 14 : r < 0.9 ? 6 : -4,
          partStock: ok ? -6 : -10,
          powerUsage: ok ? -4 : 6,
          experimentStability: ok ? 4 : -3,
        },
        resourceDeltas: [{ resourceKey: 'grid_power', roomId: null, delta: ok ? 2 : -4 }],
      };
    }
    case 'calibrate_sensor': {
      const ok = r < 0.77;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok ? 'Sensor chain aligned — drift within tolerance.' : 'Offset nudged; second pass tomorrow.',
        activityStatus: 'running calibration curves',
        roomDelta: {
          experimentStability: ok ? 6 : 2,
          machineCondition: ok ? 3 : 1,
          powerUsage: ok ? 1 : 4,
        },
      };
    }
    case 'run_experiment': {
      const boom = r < 0.08;
      const ok = r < 0.66;
      return {
        outcome: boom ? 'FAIL' : ok ? 'SUCCESS' : 'PARTIAL',
        summary: boom
          ? 'Exciting! Brief plasma burp — fume hood earned its paycheck.'
          : ok
            ? 'Run complete — interesting peak at 442nm.'
            : 'Inconclusive curve — catalyst may be tired.',
        activityStatus: boom ? 'venting and grinning' : ok ? 'logging results' : 'rethinking methodology',
        roomDelta: boom
          ? { experimentStability: -18, powerUsage: 22, machineCondition: -6, partStock: -4 }
          : ok
            ? { experimentStability: 10, powerUsage: 8, partStock: -2 }
            : { experimentStability: -4, powerUsage: 5 },
        resourceDeltas: [{ resourceKey: 'grid_power', roomId: null, delta: boom ? -8 : ok ? -3 : -2 }],
      };
    }
    case 'stabilize_power': {
      const ok = r < 0.73;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok ? 'Load shed staged — spikes flattened.' : 'Stabilized partially; reroute manual noted.',
        activityStatus: 'at the breaker board',
        roomDelta: {
          powerUsage: ok ? -18 : -8,
          machineCondition: ok ? 4 : 1,
          experimentStability: ok ? 6 : 2,
        },
        resourceDeltas: [{ resourceKey: 'grid_power', roomId: null, delta: ok ? 8 : 4 }],
      };
    }
    default:
      return { outcome: 'PARTIAL', summary: 'Lab improvisation.', activityStatus: 'idle at bench' };
  }
}

export async function runTechnicianEffect(ctx: RoomEffectContext): Promise<RoomEffectHandlerResult> {
  if (ctx.agent.currentRoomName !== 'Workshop / Science Lab') {
    return {
      outcome: 'PARTIAL',
      summary: 'Tools are in the workshop — this hallway has opinions only.',
      activityStatus: 'looking for the lab',
    };
  }
  return lab(ctx);
}
