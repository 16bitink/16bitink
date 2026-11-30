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
  intro: 'Nippers hunt in this drop. Keep your hearts: dodge their jaws and keep eating.',
  goal: { kind: 'grow', step: 2, text: 'Grow two steps' },
  reward: { parts: [{ kind: 'cilia', tier: 2 }], patterns: ['stipple'] },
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
