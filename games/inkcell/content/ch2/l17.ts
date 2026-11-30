import type { LevelDef } from '../../src/level/types';

/**
 * Level 17, Low Tide: the water drains. A `drain` twist scales the drop
 * radius over time (linear between keys, holding the last): the pool shrinks
 * to about half, squeezing food, hunters and you into less room. Hunters meet
 * you more often late on; the sand grains are refuges. Goal: survive the
 * ebb (`survive`) and grow two steps. A Nipper carries the spike III mutation.
 */
export const L17: LevelDef = {
  id: 'ch2-17',
  number: 17,
  chapter: 2,
  name: 'Low Tide',
  intro: 'The tide is going out and the pool is shrinking. Eat, grow, and keep away from the Nippers as the water pulls in.',
  goal: { kind: 'all', goals: [{ kind: 'survive', seconds: 110 }, { kind: 'ring', part: 'spike' }, { kind: 'grow', step: 2 }], text: 'Survive the ebb, take the spike from a Nipper, grow two steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['plates', 'jet'],
  twists: [{ kind: 'drain', keys: [{ at: 0, scale: 1 }, { at: 70, scale: 0.7 }, { at: 140, scale: 0.42 }] }],
  rocks: [
    { x: 70, y: 40, r: 18 }, { x: -80, y: -50, r: 20 }, { x: 10, y: 120, r: 18 }, { x: -140, y: 90, r: 22 },
    { x: 150, y: -90, r: 24 },
  ],
  steps: [
    {
      drop: 290,
      grow: 72,
      plants: 46,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 9, flock: true },
        { species: 'dinoflagellate', count: 3 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'spike', tier: 3, carrier: 'nipper' }],
    },
    {
      drop: 380,
      grow: 90,
      plants: 46,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 7, flock: true },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'nipper', count: 3, chase: 3, respawn: 12 },
        { species: 'stalker', count: 1, respawn: 20 },
      ],
    },
    {
      drop: 480,
      grow: 20,
      plants: 40,
      populations: [{ species: 'comb', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
