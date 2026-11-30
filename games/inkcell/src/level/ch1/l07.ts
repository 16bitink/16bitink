import type { LevelDef } from '../types';

/**
 * Level 7, Keep Up: a Blob (amoeba, 3x your radius) hunts through the drop
 * and engulfs anything under 0.6 of its size, you included (its bite costs
 * 1.5 hearts). A lone Nipper carries the whip tail II mutation and hunts
 * you: swallow it (your spike stings it if it bites first), grab the drop; it lights
 * Divide, and the faster whip makes you quick enough to leave the Blob behind.
 * Every step has its own Blob, one size up, so it never stops hunting.
 */
export const L07: LevelDef = {
  id: 'ch1-7',
  number: 7,
  chapter: 1,
  name: 'Keep Up',
  intro: 'A Blob is hunting, and it eats anything small. A Nipper carries a whip tail mutation: eat it, wear the whip, and outswim the Blob.',
  goal: {
    kind: 'all',
    text: 'Eat the Nipper for its whip tail II, wear it, grow two steps',
    goals: [
      { kind: 'ring', part: 'whip' },
      { kind: 'hasPart', part: 'whip', tier: 2 },
      { kind: 'grow', step: 2 },
    ],
  },
  startStep: 0,
  expects: ['jaws', 'spike'],
  divide: { meals: 200 }, // only the ring lights it
  steps: [
    {
      drop: 240,
      grow: 36,
      plants: 50,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'blob', count: 1, speed: 1.0, respawn: 50 },
      ],
      rings: [{ part: 'whip', tier: 2, carrier: 'nipper', carrierTier: 0, at: { x: -130, y: 70 } }],
    },
    {
      drop: 360,
      grow: 42,
      plants: 54,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 1, chase: 3, respawn: 15 },
        { species: 'blob', count: 1, speed: 1.0, respawn: 50 },
      ],
    },
    {
      drop: 480,
      grow: 16,
      plants: 48,
      populations: [
        { species: 'grazer', count: 4 },
        { species: 'blob', count: 1 },
      ],
    },
  ],
};
