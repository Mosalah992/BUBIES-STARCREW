import type { RoomEffectContext, RoomEffectHandlerResult } from './types.js';

function med(ctx: RoomEffectContext): RoomEffectHandlerResult {
  const r = ctx.roll();
  const st = ctx.roomState;
  const queue = st.patientQueue ?? 0;
  const urgency = st.treatmentUrgency ?? 0;

  switch (ctx.decision.action) {
    case 'inspect_patient': {
      const ok = r < 0.82;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok
          ? queue > 0
            ? `Quick assessment: ${queue} in queue; vitals trending stable.`
            : 'Quiet bay — ran mock drills on manikins.'
          : 'Portable scanner threw a calibration warning.',
        activityStatus: 'rounding on patients',
        roomDelta: ok ? { treatmentUrgency: Math.max(0, urgency - 3) } : { sanitation: -1 },
      };
    }
    case 'diagnose_condition': {
      const ok = r < 0.72;
      return {
        outcome: ok ? 'SUCCESS' : r < 0.92 ? 'PARTIAL' : 'FAIL',
        summary: ok
          ? 'Diagnosis logged — dehydration + stress, treatable.'
          : r < 0.92
            ? 'Inconclusive labs — recheck next shift.'
            : 'Misread artifact as fever — chart corrected.',
        activityStatus: 'charting diagnosis',
        roomDelta: ok
          ? { treatmentUrgency: -6, supplyLevel: -2 }
          : r < 0.92
            ? { treatmentUrgency: -2 }
            : { sanitation: -2, treatmentUrgency: 2 },
        resourceDeltas: [{ resourceKey: 'med_supplies', roomId: ctx.agent.currentRoomId, delta: ok ? -3 : -1 }],
      };
    }
    case 'treat_patient': {
      if (queue <= 0 && r < 0.35) {
        return {
          outcome: 'PARTIAL',
          summary: 'No patients — ran sterilize pass and updated templates.',
          activityStatus: 'preparing bay',
          roomDelta: { sanitation: 4 },
        };
      }
      const ok = r < 0.74;
      return {
        outcome: ok ? 'SUCCESS' : r < 0.9 ? 'PARTIAL' : 'FAIL',
        summary: ok
          ? 'Patient stabilized; discharge paperwork queued.'
          : r < 0.9
            ? 'Stabilized partially — needs observation.'
            : 'Dressing seal failed — reopened case.',
        activityStatus: ok ? 'closing a chart' : 'damage control',
        roomDelta: {
          patientQueue: ok ? -1 : r < 0.9 ? 0 : 1,
          treatmentUrgency: ok ? -8 : r < 0.9 ? -3 : 5,
          sanitation: ok ? 1 : -4,
          supplyLevel: ok ? -5 : -8,
        },
        resourceDeltas: [{ resourceKey: 'med_supplies', roomId: ctx.agent.currentRoomId, delta: ok ? -4 : -10 }],
      };
    }
    case 'restock_medbay': {
      const ok = r < 0.78;
      return {
        outcome: ok ? 'SUCCESS' : 'PARTIAL',
        summary: ok ? 'Cargo tie-down complete — autoclave happy.' : 'Partial pallet — manifest mismatch.',
        activityStatus: 'unpacking crates',
        roomDelta: {
          supplyLevel: ok ? 14 : 6,
          sanitation: ok ? 2 : -1,
        },
        resourceDeltas: [{ resourceKey: 'med_supplies', roomId: ctx.agent.currentRoomId, delta: ok ? 12 : 5 }],
      };
    }
    case 'quarantine_case': {
      const ok = r < 0.64;
      return {
        outcome: ok ? 'SUCCESS' : r < 0.88 ? 'PARTIAL' : 'FAIL',
        summary: ok
          ? 'Isolation field verified; station notified.'
          : r < 0.88
            ? 'Quarantine soft-sealed — engineering on standby.'
            : 'Containment alarm tripped — minor panic, controlled.',
        activityStatus: ok ? 'monitoring iso chamber' : 'calming crew comms',
        roomDelta: ok
          ? { patientQueue: -1, treatmentUrgency: -6, sanitation: -6 }
          : r < 0.88
            ? { treatmentUrgency: -3, sanitation: -3 }
            : { treatmentUrgency: 4, sanitation: -8 },
      };
    }
    default:
      return { outcome: 'PARTIAL', summary: 'Med bay improvisation.', activityStatus: 'idle in medbay' };
  }
}

export async function runDoctorEffect(ctx: RoomEffectContext): Promise<RoomEffectHandlerResult> {
  if (ctx.agent.currentRoomName !== 'Med Bay') {
    return {
      outcome: 'PARTIAL',
      summary: 'Clinical supplies are in Med Bay — you are not.',
      activityStatus: 'looking for medbay',
    };
  }
  return med(ctx);
}
