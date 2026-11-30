import type { LevelDef } from '../../src/level/types';

/**
 * Level 49, Many Cells: the last level before Big Daff. A colony of three (`colony.start`) and grow to the
 * full size, with every hunter of the lake about: circling packs, Copepods, Frost Nippers. Reward: the sisters
 * share your parts at full tier (`colony.parts: 'full'`).
 */
export const L49: LevelDef = {
  id: 'ch5-49',
  number: 49,
  chapter: 5,
  name: 'Many Cells',
  intro: 'Three sisters, one body in the making. Grow to your full size with all of them beside you.',
  goal: { kind: 'all', goals: [{ kind: 'colony', count: 3 }, { kind: 'grow', step: 3 }], text: 'Keep three sisters with you and grow to full size' },
  startStep: 0,
  divide: { meals: 22 },
  colony: { start: 3 },
  steps: [
    {
      drop: 260,
      grow: 38,
      plants: 46,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'copepod', count: 2, chase: 3, respawn: 14 },
        { species: 'nipper', count: 2, behaviour: 'circle', respawn: 14 },
        { species: 'flea', count: 2, tier: 0, respawn: 10 },
      ],
    },
    {
      drop: 340,
      grow: 44,
      plants: 46,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'copepod', count: 3, chase: 3, respawn: 12 },
        { species: 'nipper', count: 3, behaviour: 'circle', respawn: 14 },
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
      ],
    },
    {
      drop: 420,
      grow: 52,
      plants: 46,
      plantRespawn: 3,
      populations: [
        { species: 'copepod', count: 3, chase: 3, respawn: 12 },
        { species: 'nipper', count: 3, behaviour: 'circle', respawn: 14 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
        { species: 'flea', count: 3, respawn: 10 },
      ],
    },
    { drop: 500, grow: 20, plants: 40, populations: [{ species: 'flea', count: 3 }, { species: 'volvox', count: 2 }] },
  ],
  reward: { colony: { size: 3, parts: 'full' } },
};
