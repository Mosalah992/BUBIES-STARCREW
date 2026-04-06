import type { RoomEffectContext, RoomEffectHandlerResult } from './types.js';

function hydro(ctx: RoomEffectContext): RoomEffectHandlerResult {
  const r = ctx.roll();
  switch (ctx.decision.action) {
    case 'inspect_plants': {
      const ok = r < 0.85;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok
          ? 'Trays look steady; no pests spotted.'
          : 'One sensor flickers — might be condensation.',
        activityStatus: 'inspecting trays',
        roomDelta: ok ? { anomalyRisk: -1 } : {},
        memoryBody: ok ? 'Routine inspection: plants nominal.' : 'Noted flaky sensor near vine rack.',
      };
    }
    case 'water_plants': {
      const spill = r < 0.12;
      const ok = r < 0.75;
      return {
        outcome: spill ? 'PARTIAL' : ok ? 'SUCCESS' : 'FAIL',
        summary: spill
          ? 'Overfilled a tray — slip hazard logged, plants okay.'
          : ok
            ? 'Moisture balanced across trays.'
            : 'Manifold hiccup — moisture barely moved.',
        activityStatus: spill ? 'mopping puddle' : ok ? 'watering trays' : 'swearing at couplings',
        roomDelta: {
          moisture: ok ? 8 : 2,
          plantHealth: ok ? 3 : -1,
          anomalyRisk: spill ? 2 : ok ? -1 : 3,
          growth: ok ? 1 : 0,
        },
        resourceDeltas: [{ resourceKey: 'biomass_yield', roomId: ctx.agent.currentRoomId, delta: ok ? 2 : -1 }],
      };
    }
    case 'prune_growth': {
      const ok = r < 0.8;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok ? 'Pruned runaway vines — canopy breathing again.' : 'Stopped early; blade dulled mid-row.',
        activityStatus: 'pruning vines',
        roomDelta: {
          growth: ok ? 6 : 2,
          plantHealth: ok ? 4 : 1,
          anomalyRisk: ok ? -2 : 0,
        },
      };
    }
    case 'harvest_crop': {
      const ok = r < 0.7;
      return {
        outcome: ok ? 'SUCCESS' : r < 0.9 ? 'PARTIAL' : 'FAIL',
        summary: ok
          ? 'Harvest logged to biomass ledger — smells like Earth.'
          : r < 0.9
            ? 'Only half the rack was ready — partial yield.'
            : 'Sealed pod jammed; harvest aborted.',
        activityStatus: ok ? 'packing harvest' : 'negotiating with a jammed pod',
        roomDelta: ok
          ? { growth: -12, plantHealth: 2, nutrientLevel: -6, moisture: -4 }
          : r < 0.9
            ? { growth: -5, nutrientLevel: -3 }
            : { anomalyRisk: 4 },
        resourceDeltas: [{ resourceKey: 'biomass_yield', roomId: ctx.agent.currentRoomId, delta: ok ? 10 : r < 0.9 ? 4 : -2 }],
      };
    }
    case 'investigate_blight': {
      const clear = r < 0.55;
      return {
        outcome: clear ? 'SUCCESS' : r < 0.85 ? 'PARTIAL' : 'FAIL',
        summary: clear
          ? 'False alarm — nutrient film, not mold.'
          : r < 0.85
            ? 'Containment tent deployed; monitoring overnight.'
            : 'Spores confirmed — purge cycle required.',
        activityStatus: clear ? 'relieved' : 'in containment gear',
        roomDelta: clear
          ? { anomalyRisk: -10, plantHealth: 2 }
          : r < 0.85
            ? { anomalyRisk: -4, plantHealth: -2, nutrientLevel: -5 }
            : { anomalyRisk: 8, plantHealth: -8 },
        resourceDeltas: [{ resourceKey: 'biomass_yield', roomId: ctx.agent.currentRoomId, delta: clear ? 1 : -6 }],
      };
    }
    default:
      return {
        outcome: 'PARTIAL',
        summary: 'Unclear what to do in the garden — improvised check.',
        activityStatus: 'idle in hydroponics',
      };
  }
}

export async function runGardenerEffect(ctx: RoomEffectContext): Promise<RoomEffectHandlerResult> {
  if (ctx.agent.currentRoomName !== 'Hydroponics Garden') {
    return {
      outcome: 'PARTIAL',
      summary: 'Wrong room — garden gear is back in Hydroponics.',
      activityStatus: 'looking for the right door',
    };
  }
  return hydro(ctx);
}
