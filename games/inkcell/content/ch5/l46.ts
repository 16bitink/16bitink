import type { LevelDef } from '../../src/level/types';

/**
 * Level 46, Hunter Pack: `protect` for 2 minutes with the colony of three (the save's sisters; `colony.start`
 * has them with you from the start). Mixed hunter packs circle their prey, sisters first, and Copepods leap in
 * between. Reward: the sisters share your parts at tier I (`colony.parts: 'tier1'`), so they fight back.
 */
export const L46: LevelDef = {
  id: 'ch5-46',
  number: 46,
  chapter: 5,
  name: 'Hunter Pack',
  intro: 'A pack circles your colony: nippers, copepods, all of them hungry for the small ones. Hold together for two minutes.',
  goal: { kind: 'protect', seconds: 120, count: 3, text: 'Keep all three sisters with you for two minutes' },
  startStep: 0,
  divide: { meals: 20 },
  colony: { start: 3 },
  steps: [
    {
      drop: 270,
      grow: 70,
      plants: 46,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'nipper', count: 3, behaviour: 'circle', respawn: 14 },
        { species: 'copepod', count: 1, chase: 3, respawn: 18 },
        { species: 'flea', count: 2, tier: 0, respawn: 10 },
      ],
    },
    {
      drop: 360,
      grow: 20,
      plants: 44,
      populations: [
        { species: 'nipper', count: 3, behaviour: 'circle', respawn: 14 },
        { species: 'copepod', count: 2, chase: 3, respawn: 16 },
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
      ],
    },
  ],
  reward: { colony: { size: 3, parts: 'tier1' } },
};
