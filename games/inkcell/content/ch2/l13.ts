import type { LevelDef } from '../../src/level/types';

/**
 * Level 13, Glass Lunch: crack diatoms. Glass boxes (3 meals, DNA 4) that any
 * mouth eats ~6x slower, but jaws crack at half the normal time: the goal
 * counts cracks (`crack`). Sand grains shelter a slow tide that brings more
 * diatoms each flood. A Comb larva drifts about for a snack, and carries the jaws III mutation.
 */
export const L13: LevelDef = {
  id: 'ch2-13',
  number: 13,
  chapter: 2,
  name: 'Glass Lunch',
  intro: 'Glass boxes on the sand: diatoms! Your jaws crack them open fast. Crack ten before lunch ends.',
  goal: { kind: 'all', goals: [{ kind: 'crack', count: 10 }, { kind: 'ring', part: 'jaws' }, { kind: 'grow', step: 2 }], text: 'Crack ten diatoms, take the jaws from a Comb larva, grow two steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['plates', 'jet'],
  twists: [{ kind: 'current', mode: 'tide', angle: 0.6, strength: 1.0, period: 40, phase: 0.05, brings: 5 }],
  rocks: [
    { x: 100, y: 20, r: 20 }, { x: -110, y: -60, r: 22 }, { x: 20, y: 140, r: 18 }, { x: -170, y: 100, r: 26 },
    { x: 200, y: -110, r: 28 },
  ],
  steps: [
    {
      drop: 240,
      grow: 92,
      plants: 40,
      diatoms: 5,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'dinoflagellate', count: 3 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 92,
      plants: 40,
      diatoms: 5,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'jaws', tier: 3, carrier: 'comb', carrierTier: 0 }],
    },
    {
      drop: 460,
      grow: 20,
      plants: 30,
      diatoms: 5,
      populations: [{ species: 'comb', count: 2 }, { species: 'nipper', count: 1 }],
    },
  ],
};
