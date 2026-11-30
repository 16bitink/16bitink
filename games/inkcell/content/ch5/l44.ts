import type { LevelDef } from '../../src/level/types';

/**
 * Level 44, Together: `pop {species, count}` with a colony. Your two sisters (colonyBefore(44): copying your
 * look, no weapons yet; `colony.start` has them with you from the start) forage beside you (half of each meal
 * is yours: the long first step goes much faster) and, unarmed, run past you with a hunter on their tail, so you
 * bite it. Hunters go for the nearest colony member they see. Weapons for the sisters are L46's reward.
 */
export const L44: LevelDef = {
  id: 'ch5-44',
  number: 44,
  chapter: 5,
  name: 'Together',
  intro: 'Your sisters swim with you: they eat for you and lead the Nippers to your jaws. Pop eight of them together.',
  goal: { kind: 'pop', species: 'nipper', count: 8, text: 'Pop eight Nippers with your colony' },
  startStep: 0,
  divide: { meals: 20 },
  colony: { start: 2 },
  steps: [
    {
      drop: 300,
      grow: 66,
      plants: 46,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'flea', count: 2, tier: 0, respawn: 12 },
        { species: 'nipper', count: 1, chase: 3, respawn: 16 },
      ],
    },
    {
      drop: 300,
      grow: 20,
      plants: 40,
      populations: [
        { species: 'nipper', count: 7, chase: 4, respawn: 5 },
        { species: 'copepod', count: 1, chase: 3, respawn: 16 },
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
      ],
    },
  ],
  reward: { patterns: ['glow'] },
};
