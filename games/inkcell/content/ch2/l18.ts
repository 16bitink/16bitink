import type { LevelDef } from '../../src/level/types';

/**
 * Level 18, Forams' Garden: a lush patch where Forams graze. Their shells are
 * plates III at the front only (60% off hits from ahead), so the goal is to
 * pop four (`pop foram`) by biting their sides and backs; a Foram turns
 * slowly. The garden is thick with plants and Forams compete for the beads.
 * One Foram carries the filter III mutation.
 */
export const L18: LevelDef = {
  id: 'ch2-18',
  number: 18,
  chapter: 2,
  name: 'Forams’ Garden',
  intro: 'A lush garden, grazed by Forams. Their shells are thick at the front and thin at the sides. Pop four.',
  goal: { kind: 'all', goals: [{ kind: 'pop', species: 'foram', count: 4 }, { kind: 'ring', part: 'filter' }, { kind: 'grow', step: 2 }], text: 'Pop four Forams (one carries the filter) and grow two steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['plates', 'jet'],
  rocks: [
    { x: 90, y: 50, r: 22 }, { x: -110, y: -40, r: 24 }, { x: 20, y: -130, r: 20 }, { x: -150, y: 110, r: 26 },
    { x: 180, y: -110, r: 28 }, { x: -20, y: 160, r: 20 },
  ],
  steps: [
    {
      drop: 260,
      grow: 66,
      plants: 60,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'foram', count: 3, respawn: 18 },
        { species: 'dinoflagellate', count: 3 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'filter', tier: 3, carrier: 'foram' }],
    },
    {
      drop: 350,
      grow: 80,
      plants: 60,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'foram', count: 4, respawn: 18 },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 460,
      grow: 20,
      plants: 50,
      populations: [{ species: 'foram', count: 3 }, { species: 'comb', count: 2 }, { species: 'nipper', count: 1 }],
    },
  ],
};
