import type { LevelDef } from '../types';

/**
 * Level 4, Divide: the Divide button lights after 8 meals. Dividing opens
 * the editor (the scene does it on the 'divide' event, then calls
 * sim.applyDesign); the goal wants jaws on the daughter. Nippers are kept
 * few so the editor lesson is not a fight.
 */
export const L04: LevelDef = {
  id: 'ch1-4',
  number: 4,
  chapter: 1,
  name: 'Divide',
  intro: 'Eat until the Divide button glows. Your daughter cell can wear the jaws you found.',
  goal: {
    kind: 'all',
    text: 'Divide once, add jaws, grow two steps',
    goals: [
      { kind: 'divide', count: 1 },
      { kind: 'hasPart', part: 'jaws' },
      { kind: 'grow', step: 2 },
    ],
  },
  reward: { parts: [{ kind: 'filter', tier: 2 }], inks: ['rose'] },
  startStep: 0,
  divide: { meals: 8 },
  steps: [
    {
      drop: 210,
      grow: 42,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 }, // with jaws, grazers become prey (bite them, eat the protein)
        { species: 'nipper', count: 1, chase: 3, respawn: 15 },
      ],
    },
    {
      drop: 320,
      grow: 46,
      plants: 50,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 3.5, respawn: 12 },
      ],
    },
    {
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
