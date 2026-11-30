import type { LevelDef } from '../../src/level/types';

/**
 * Level 14, Stalker: Didinium-like ambushers aim (0.7 s), charge in a straight
 * line (1.3 s) and then drift tired (1.6 s: bite it then). Sand grains stop a
 * charge, so swim past a grain and let it overshoot. One Stalker carries the
 * shell plates II ring: take it (any bite that pops it, or a swallow). Plates
 * II then wear on the front, which is where Stalkers hit. Reward: the ring.
 */
export const L14: LevelDef = {
  id: 'ch2-14',
  number: 14,
  chapter: 2,
  name: 'Stalker',
  intro: 'Stalkers aim, then charge in a dead-straight line. Step aside, let them fly past, and bite while they drift. One carries a mutation.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'plates' }, { kind: 'grow', step: 2 }], text: 'Take the Stalker’s plates mutation and grow two steps' },
  startStep: 0,
  divide: { meals: 200 },
  expects: ['plates', 'jet'],
  rocks: [
    { x: 90, y: 30, r: 20 }, { x: -100, y: -50, r: 22 }, { x: 10, y: 140, r: 20 }, { x: -170, y: 110, r: 26 },
    { x: 190, y: -120, r: 28 }, { x: -60, y: -170, r: 20 },
  ],
  steps: [
    {
      drop: 250,
      grow: 66,
      plants: 46,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'stalker', count: 3, respawn: 18 },
        { species: 'dinoflagellate', count: 3 },
      ],
      rings: [{ part: 'plates', tier: 2, carrier: 'stalker' }],
    },
    {
      drop: 340,
      grow: 76,
      plants: 46,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'stalker', count: 2, tier: 0, respawn: 16 },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'stalker', count: 2, respawn: 18 },
      ],
    },
    {
      drop: 460,
      grow: 20,
      plants: 40,
      populations: [{ species: 'stalker', count: 2 }, { species: 'comb', count: 2 }],
    },
  ],
};
