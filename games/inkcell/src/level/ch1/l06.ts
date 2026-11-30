import type { LevelDef } from '../types';

/**
 * Level 6, Spiky Business: one Grazer carries the spike mutation. Swallow
 * it and the mutation bursts out (a drop); taking it lights the Divide button (a ring always does in a level with Divide;
 * `divide.meals` is set high so only the ring lights it), the editor opens
 * and the daughter wears the spike. Nippers that bite a spiked cell sting
 * themselves (1 heart per touch, they have 2), and once you grow a step
 * the small Nippers are prey for your jaws: both count as pops.
 */
export const L06: LevelDef = {
  id: 'ch1-6',
  number: 6,
  chapter: 1,
  name: 'Spiky Business',
  intro: 'One Grazer carries a spike mutation. Eat it, grab what drops, divide, wear the spike, and let the Nippers learn.',
  goal: {
    kind: 'all',
    text: 'Eat the Grazer for its spike, wear it, pop 3 Nippers',
    goals: [
      { kind: 'ring', part: 'spike' },
      { kind: 'hasPart', part: 'spike' },
      { kind: 'pop', species: 'nipper', count: 3 },
    ],
  },
  startStep: 0,
  expects: ['jaws'],
  divide: { meals: 200 }, // only the ring lights it
  steps: [
    {
      drop: 230,
      grow: 34,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 3, chase: 4, respawn: 8 },
      ],
      rings: [{ part: 'spike', tier: 1, carrier: 'grazer', at: { x: 75, y: -45 } }], // a teaching drop: starts near the centre
    },
    {
      // the last step: growth stops here; step-0 Nippers are now jaws-sized snacks, new ones keep coming
      drop: 330,
      grow: 99,
      plants: 52,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', tier: 0, count: 4, speed: 0.85, respawn: 5 }, // prey now: they flee, jaws swallow them
        { species: 'nipper', count: 1, chase: 3, respawn: 15 },
      ],
    },
  ],
};
