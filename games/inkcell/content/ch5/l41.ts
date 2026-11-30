import type { LevelDef } from '../../src/level/types';

/**
 * Level 41, Deep Water: chapter 5's twist, the colony. When you divide, the sister cell stays as an ally
 * (CellView.ally, species 'sister') if the colony has room: its size is the larger of the save's colony reward
 * (createSim's opts.colony, from the win cards of L41, L42, L45) and the level's own `colony.size` (this level
 * grants 1, since it teaches it). Sisters follow you, forage near you (half of each meal's growth and DNA goes to
 * you), fight hunters near you when they carry a weapon (colony.parts), and can be popped (lost: divide again).
 * Goal `colony {count}`: that many sisters with you at once.
 */
export const L41: LevelDef = {
  id: 'ch5-41',
  number: 41,
  chapter: 5,
  name: 'Deep Water',
  intro: 'The old lake, deep and green. This time, when you divide, your sister stays with you.',
  goal: { kind: 'all', goals: [{ kind: 'colony', count: 1 }, { kind: 'grow', step: 2 }], text: 'Divide, keep your sister, and grow two steps together' },
  startStep: 0,
  divide: { meals: 24 },
  colony: { size: 1 },
  steps: [
    {
      drop: 240,
      grow: 56,
      plants: 42,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'volvox', count: 2, tier: 0, scale: 0.8, respawn: 20 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 70,
      plants: 44,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
        { species: 'volvox', count: 2, respawn: 20 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    { drop: 460, grow: 20, plants: 40, populations: [{ species: 'flea', count: 3 }, { species: 'volvox', count: 2 }] },
  ],
  reward: { inks: ['gold'], colony: { size: 1 } },
};
