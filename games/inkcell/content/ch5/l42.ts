import type { LevelDef } from '../../src/level/types';

/**
 * Level 42, Volvox: the `herd {count}` goal. Volvox are green rolling colony balls (species 'volvox'): you push
 * one (it gives way) and it homes when it is inside a lit shaft (act 'home'); the goal counts Volvox herded
 * into a shaft. Your sister (colonyBefore(42) = 1) nudges them too and forages with you. The shafts drift, so
 * the light you herd into moves.
 */
export const L42: LevelDef = {
  id: 'ch5-42',
  number: 42,
  chapter: 5,
  name: 'Volvox',
  intro: 'The Volvox roll like green lanterns, and they love the light. Push three of them into the sunbeams.',
  goal: { kind: 'all', goals: [{ kind: 'herd', count: 3 }, { kind: 'grow', step: 1 }], text: 'Herd three Volvox into the light and grow one step' },
  startStep: 0,
  divide: { meals: 22 },
  shafts: [
    { x: -150, y: -70, r: 48, to: { x: -60, y: -120 }, period: 70 },
    { x: 150, y: 80, r: 48, to: { x: 60, y: 130 }, period: 80, phase: 0.4 },
  ],
  steps: [
    {
      drop: 300,
      grow: 125,
      plants: 46,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'volvox', count: 5, tier: 0, respawn: 20 },
        { species: 'flea', count: 2, tier: 0, respawn: 12 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    { drop: 360, grow: 20, plants: 40, populations: [{ species: 'volvox', count: 4 }, { species: 'flea', count: 2 }] },
  ],
  reward: { colony: { size: 2 } },
};
