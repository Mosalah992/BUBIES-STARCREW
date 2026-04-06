import type { RoomEffectContext, RoomEffectHandlerResult } from './types.js';

const FLAVORS = [
  'Narrator: Teeze achieves nothing, beautifully.',
  'A synth-café cup became a hat. Progress?',
  'Teeze insists the arcade cabinet counts as “systems research.”',
];

export async function runSlackerEffect(ctx: RoomEffectContext): Promise<RoomEffectHandlerResult> {
  if (ctx.agent.currentRoomName !== 'Lounge / Rec Room') {
    return {
      outcome: 'PARTIAL',
      summary: 'The couch misses you — lounge is where the magic laziness happens.',
      activityStatus: 'drifting toward rec room',
      roomDelta: { distractionFactor: 2 },
    };
  }

  const r = ctx.roll();
  const st = ctx.roomState;

  switch (ctx.decision.action) {
    case 'smoke': {
      const comedy = r < 0.25;
      return {
        outcome: comedy ? 'PARTIAL' : r < 0.85 ? 'SUCCESS' : 'FAIL',
        summary: comedy
          ? 'Tried a new “meteor flavor.” Taste mostly regret. Minx will smell it.'
          : r < 0.85
            ? 'Synthetic stick burned clean; lounge fuzziness +1.'
            : 'Ash bounced into an air sensor — beep fest.',
        activityStatus: comedy ? 'coughing elegantly' : 'floating',
        roomDelta: {
          smokeLevel: r < 0.85 ? 9 : 14,
          messLevel: comedy ? 4 : 2,
          moraleDrift: comedy ? 3 : 5,
          distractionFactor: 6,
        },
        resourceDeltas: [{ resourceKey: 'crew_morale', roomId: ctx.agent.currentRoomId, delta: comedy ? 2 : 4 }],
        memoryBody: comedy ? FLAVORS[Math.floor(ctx.roll() * FLAVORS.length)] : undefined,
      };
    }
    case 'nap': {
      const dream = r < 0.18;
      return {
        outcome: dream ? 'SUCCESS' : 'PARTIAL',
        summary: dream
          ? 'Dreamt you fixed the station. Woke up — station still broken. Nice try, subconscious.'
          : 'Power nap executed with Olympic-tier commit.',
        activityStatus: 'drooling slightly',
        roomDelta: {
          messLevel: 2,
          distractionFactor: -3,
          moraleDrift: dream ? 6 : 3,
        },
        resourceDeltas: [{ resourceKey: 'crew_morale', roomId: ctx.agent.currentRoomId, delta: dream ? 5 : 2 }],
      };
    }
    case 'play_arcade': {
      const highScore = r < 0.4;
      const rage = r > 0.92;
      return {
        outcome: rage ? 'FAIL' : highScore ? 'SUCCESS' : 'PARTIAL',
        summary: rage
          ? 'Joystick drift caused fictional war crimes. Teeze demands a recount.'
          : highScore
            ? 'New high score — mostly luck, entirely celebrated.'
            : 'Okay run; lost to a child’s ghost profile named “ZZZ.”',
        activityStatus: rage ? 'negotiating with a machine' : 'flexing',
        roomDelta: {
          distractionFactor: rage ? 20 : 12,
          messLevel: rage ? 6 : 3,
          moraleDrift: highScore ? 7 : rage ? -4 : 2,
        },
        resourceDeltas: [{ resourceKey: 'crew_morale', roomId: ctx.agent.currentRoomId, delta: highScore ? 6 : rage ? -3 : 2 }],
      };
    }
    case 'wander': {
      return {
        outcome: 'PARTIAL',
        summary: 'Wandered in a circle. Philosophically, that counts.',
        activityStatus: 'going places, slowly',
        roomDelta: { messLevel: 1, distractionFactor: 4 },
      };
    }
    case 'ignore_task': {
      const myth = r < 0.3;
      return {
        outcome: 'SUCCESS',
        summary: myth
          ? 'Task considered. Task rejected by committee (you).'
          : 'If you don’t look at the backlog, it can’t hurt you. Science.',
        activityStatus: 'studying the ceiling',
        roomDelta: { distractionFactor: 5, moraleDrift: 1 },
      };
    }
    case 'accidentally_discover': {
      const roll = r;
      if (roll < 0.12) {
        return {
          outcome: 'FAIL',
          summary:
            'Accidentally bought 400 credits of “mystery protein.” It’s crackers. Expensive crackers.',
          activityStatus: 'eating suspicious crackers',
          roomDelta: { messLevel: 8, smokeLevel: 2, distractionFactor: 10 },
          resourceDeltas: [{ resourceKey: 'crew_morale', roomId: ctx.agent.currentRoomId, delta: -2 }],
        };
      }
      if (roll < 0.35) {
        return {
          outcome: 'PARTIAL',
          summary:
            '“Discovered” a secret compartment. It was lint. The lint now has a name: Greg.',
          activityStatus: 'bonding with Greg',
          roomDelta: { messLevel: 3, moraleDrift: 2, distractionFactor: 6 },
        };
      }
      if (roll < 0.62) {
        return {
          outcome: 'SUCCESS',
          summary:
            'Found an unlogged snack stash behind a panel. You’re a hero (to yourself). Station morale disagrees but adapts.',
          activityStatus: 'snack smuggling',
          roomDelta: { messLevel: 5, moraleDrift: 8, distractionFactor: 4 },
          resourceDeltas: [{ resourceKey: 'crew_morale', roomId: ctx.agent.currentRoomId, delta: 6 }],
        };
      }
      return {
        outcome: 'SUCCESS',
        summary:
          'Leaned on a loose panel — exposed a mislabeled coolant bypass. Lilhade will be annoyed you helped. Teeze feigns innocence.',
        activityStatus: 'accidentally useful',
        roomDelta: { messLevel: 4, distractionFactor: 8, smokeLevel: 1 },
        resourceDeltas: [
          { resourceKey: 'crew_morale', roomId: ctx.agent.currentRoomId, delta: 4 },
          { resourceKey: 'grid_power', roomId: null, delta: 2 },
        ],
      };
    }
    default:
      return {
        outcome: 'PARTIAL',
        summary: FLAVORS[Math.floor(ctx.roll() * FLAVORS.length)] ?? 'Slacking achieved.',
        activityStatus: 'professional loafer',
      };
  }
}
