import type { LevelDef } from '../types';

/**
 * Level 5, Raindrops: the chapter twist. A raindrop is ~2 mm, dozens of
 * screens at this size, so it always lands off screen: a shadow and a
 * rumble from one side, an edge arrow, then its crest sweeps the whole
 * drop, shoving everything along and leaving Nippers tumbling (dazed: dodge
 * or bite them). Each drop washes in pollen grains, big golden treats worth
 * four meals: the rain is how you grow fast here.
 */
export const L05: LevelDef = {
  id: 'ch1-5',
  number: 5,
  chapter: 1,
  name: 'Raindrops',
  intro: 'Rain on the puddle! Each drop is bigger than your whole world. Watch for its wave: it brings golden pollen, and it knocks Nippers silly.',
  goal: { kind: 'all', goals: [{ kind: 'eat', count: 5, food: 'pollen' }, { kind: 'grow', step: 2 }, { kind: 'ring', part: 'jaws' }], text: 'Eat 5 pollen, grow two steps, take the jaws II' },
  reward: { patterns: ['stripes'] }, // parts only ever drop from a cell (owner, 2026-11-30)
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['jaws'],
  twists: [{ kind: 'rain', every: 15, strength: 5, pollen: 3 }],
  steps: [
    {
      drop: 220,
      grow: 62,
      plants: 40,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
      ],
      rings: [{ part: 'jaws', tier: 2, carrier: 'nipper' }], // a glowing Nipper: a rain crest knocks it silly, then bite
    },
    {
      drop: 330,
      grow: 74,
      plants: 42,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
      ],
    },
    {
      drop: 480,
      grow: 16,
      plants: 40,
      populations: [
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2 },
        { species: 'puffball', count: 1 },
      ],
    },
  ],
};
