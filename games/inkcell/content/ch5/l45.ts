import type { LevelDef } from '../../src/level/types';

/**
 * Level 45, The Current: a tide `current` twist in the lake (chapter 2's twist, now with a colony of 2 in tow:
 * sisters drift with you and forage near you). Plants wash in off screen upstream each half-cycle (`brings`), so
 * facing the current is where the meals are. Goal: grow three steps.
 */
export const L45: LevelDef = {
  id: 'ch5-45',
  number: 45,
  chapter: 5,
  name: 'The Current',
  intro: 'The lake breathes: a slow current pulls one way, rests, then pulls back. Keep your sisters close and grow three steps.',
  goal: { kind: 'grow', step: 3, text: 'Grow three steps in the lake current' },
  startStep: 0,
  divide: { meals: 22 },
  twists: [{ kind: 'current', mode: 'tide', angle: 0.6, strength: 1.6, period: 50, phase: 0.1, brings: 8, bringsKind: 'plant' }],
  rocks: [
    { x: 120, y: -40, r: 24 }, { x: -140, y: 70, r: 26 }, { x: 20, y: 140, r: 22 }, { x: -60, y: -140, r: 24 },
    { x: 230, y: 120, r: 30 }, { x: -240, y: -90, r: 30 },
  ],
  steps: [
    {
      drop: 280,
      grow: 50,
      plants: 34,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'flea', count: 2, tier: 0, respawn: 12 },
        { species: 'volvox', count: 2, tier: 0, respawn: 20 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 64,
      plants: 34,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
        { species: 'copepod', count: 1, chase: 3, respawn: 16 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 400,
      grow: 80,
      plants: 34,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'flea', count: 3, respawn: 10 },
        { species: 'copepod', count: 2, chase: 3, respawn: 14 },
        { species: 'nipper', count: 2, behaviour: 'circle', respawn: 16 },
      ],
    },
    { drop: 440, grow: 20, plants: 34, populations: [{ species: 'flea', count: 3 }, { species: 'volvox', count: 2 }] },
  ],
  reward: { colony: { size: 3 } },
};
