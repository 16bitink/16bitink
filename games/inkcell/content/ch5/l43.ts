import type { LevelDef } from '../../src/level/types';

/**
 * Level 43, Copepods: a `protect` goal (seconds with at least `count` sisters alive; the clock pauses while you
 * have fewer, so divide again to fill the colony). `colony.start` puts sisters with you from the start (the
 * save's colony of 2 by now). Copepods (behaviour `jump`) see a colony member, aim (act 'aim'), leap at it
 * (act 'jump', an impulse) and glide; they go for sisters as readily as for you. A circling pack (behaviour
 * `circle` on any hunter) rings its prey, sisters first, and darts in one at a time.
 */
export const L43: LevelDef = {
  id: 'ch5-43',
  number: 43,
  chapter: 5,
  name: 'Copepods',
  intro: 'Copepods leap at anything small, and your sisters are small. Keep your colony of two together.',
  goal: { kind: 'protect', seconds: 100, count: 2, text: 'Keep both sisters with you for 100 seconds' },
  startStep: 0,
  divide: { meals: 20 },
  colony: { start: 2 },
  steps: [
    {
      drop: 260,
      grow: 70,
      plants: 46,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'copepod', count: 3, chase: 3, respawn: 12 },
        { species: 'nipper', count: 2, behaviour: 'circle', respawn: 16 },
        { species: 'volvox', count: 1, tier: 0, scale: 0.8 },
      ],
    },
    {
      drop: 360,
      grow: 20,
      plants: 44,
      populations: [
        { species: 'flea', count: 3, tier: 0, respawn: 10 },
        { species: 'copepod', count: 3, chase: 3, respawn: 12 },
      ],
    },
  ],
  reward: { colony: { look: true } },
};
