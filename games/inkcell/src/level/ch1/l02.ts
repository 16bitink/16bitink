import type { LevelDef } from '../types';

/**
 * Level 2, Company: Nippers (small hunters with jaws) arrive. Teaches
 * hearts and dodging. Nippers chase a player up to 1.12x their radius,
 * give up after `chase` seconds and rest; once you grow a step, the step-0
 * Nippers (1.1 vs your 1.6) flee from you and the step-1 ones rise.
 */
export const L02: LevelDef = {
  id: 'ch1-2',
  number: 2,
  chapter: 1,
  name: 'Company',
  intro: 'Nippers hunt in this drop. Keep your hearts: dodge their jaws and keep eating. Watch the glowing cell: a Nipper wants it too.',
  goal: { kind: 'all', text: 'Grow two steps and take the cilia mutation', goals: [{ kind: 'grow', step: 2 }, { kind: 'ring', part: 'cilia' }] },
  reward: { patterns: ['stipple'] }, // parts only ever drop from a cell (owner, 2026-11-30)
  startStep: 0,
  steps: [
    {
      drop: 210,
      grow: 38,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 2, chase: 3, speed: 0.9, respawn: 12 }, // two gentle hunters to learn on
      ],
      // still no jaws: a Nipper kills the glowing Grazer for you and the cilia II drop out
      rings: [{ part: 'cilia', tier: 2, carrier: 'grazer', killer: 'nipper', at: { x: -70, y: 55 } }],
    },
    {
      drop: 320,
      grow: 40,
      plants: 50,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
      ],
    },
    {
      // final size: the win comes on arrival
      drop: 440,
      grow: 16,
      plants: 44,
      populations: [
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 3 },
      ],
    },
  ],
};
