import type { LevelDef } from '../../src/level/types';

/**
 * Level 37, Long Night: every shaft is lit only `from`-`until` seconds (3 s fades); after that the pond is
 * dark and the feelers' pointer is the way to food. Goal: grow two steps and survive 50 s in the dark and
 * take the feelers III mutation from a Euglena.
 */
export const L37: LevelDef = {
  id: 'ch4-37',
  number: 37,
  chapter: 4,
  name: 'Long Night',
  intro: 'The light is fading. One by one the shafts go out, and the long night begins. Follow your feelers to food.',
  goal: { kind: 'all', goals: [{ kind: 'survive', seconds: 50, in: 'dark' }, { kind: 'grow', step: 2 }, { kind: 'ring', part: 'feelers' }], text: 'Grow two steps, survive 50 seconds in the dark, take the feelers from a Euglena' },
  startStep: 0,
  expects: ['feelers', 'toxin'],
  divide: { meals: 200 },
  twists: [{ kind: 'cold', slow: 0.7 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 66, until: 70 },
    { x: 160, y: -100, r: 60, until: 55 },
    { x: -150, y: 110, r: 62, until: 85 },
    { x: 60, y: 200, r: 56, until: 40 },
  ],
  steps: [
    {
      drop: 250,
      grow: 50,
      plants: 40,
      snow: 22,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 2, respawn: 12 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
      rings: [{ part: 'feelers', tier: 3, carrier: 'euglena' }],
    },
    { drop: 340, grow: 56, plants: 44, snow: 10, populations: [{ species: 'bacterium', count: 8, flock: true }, { species: 'euglena', count: 2, respawn: 12 }, { species: 'frost', count: 2, chase: 3, respawn: 16 }] },
    { drop: 420, grow: 20, plants: 44, snow: 6, populations: [{ species: 'bacterium', count: 6, flock: true }, { species: 'frost', count: 2 }] },
  ],
  reward: {},
};
