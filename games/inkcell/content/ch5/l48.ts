import type { LevelDef } from '../../src/level/types';

/**
 * Level 48, Old Friends: a celebration. The design row wants Whirly, Zoe, Mossy and the Hydra back as friendly
 * cameos; the engine has no friendly-boss mode, so this is a busy, generous growth level (four steps, with the
 * colony, plenty of food, and the old hunters thinned to a trickle). Cameo art can come later.
 */
export const L48: LevelDef = {
  id: 'ch5-48',
  number: 48,
  chapter: 5,
  name: 'Old Friends',
  intro: 'The lake is crowded with old faces and new snacks. Nobody is angry today. Eat, grow, and bring your sisters along.',
  goal: { kind: 'grow', step: 4, text: 'Grow four steps' },
  startStep: 0,
  divide: { meals: 24 },
  colony: { start: 3 },
  steps: [
    {
      drop: 260,
      grow: 45,
      plants: 50,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 12, flock: true },
        { species: 'volvox', count: 2, tier: 0, scale: 0.8, respawn: 14 },
        { species: 'flea', count: 2, tier: 0, respawn: 10 },
        { species: 'nipper', count: 1, chase: 3, respawn: 16 },
      ],
    },
    {
      drop: 320,
      grow: 55,
      plants: 50,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
        { species: 'volvox', count: 2, respawn: 14 },
        { species: 'copepod', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 400,
      grow: 65,
      plants: 50,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'flea', count: 3, respawn: 10 },
        { species: 'volvox', count: 2, respawn: 14 },
        { species: 'copepod', count: 2, chase: 3, respawn: 14 },
        { species: 'nipper', count: 2, behaviour: 'circle', respawn: 16 },
      ],
    },
    {
      drop: 480,
      grow: 75,
      plants: 50,
      plantRespawn: 3,
      populations: [
        { species: 'flea', count: 3, respawn: 10 },
        { species: 'volvox', count: 3, respawn: 14 },
        { species: 'copepod', count: 2, chase: 3, respawn: 14 },
      ],
    },
    { drop: 560, grow: 20, plants: 40, populations: [{ species: 'flea', count: 3 }, { species: 'volvox', count: 2 }] },
  ],
  reward: { eyes: ['crown'] },
};
