import type { LevelDef } from '../types';

/**
 * Level 1, First Bites: steering and eating, nothing that hurts.
 * Worked example: two steps. Step 0 is the level; step 1 exists so the
 * bigger life can be seen rising 'below' and so "grow one step" has
 * somewhere to go. Reaching step 1 with 25 beads eaten wins.
 */
export const L01: LevelDef = {
  id: 'ch1-1',
  number: 1,
  chapter: 1,
  name: 'First Bites',
  intro: 'A drop of puddle water, and you: a speck. Swim towards the green beads and eat.',
  goal: {
    kind: 'all',
    text: 'Eat 25 green beads and grow one step',
    goals: [
      { kind: 'eat', count: 25, food: 'plant' },
      { kind: 'grow', step: 1 },
    ],
  },
  reward: { parts: [{ kind: 'whip', tier: 1 }], inks: ['moss'] },
  startStep: 0,
  steps: [
    {
      drop: 250, // beads always on screen (view radius ~105 wu at step 0)
      grow: 48, // bacteria count 2 meals each, so the bar fills around the 30th bead
      plants: 40,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true }, // drifting snacks: any mouth swallows them
        { species: 'grazer', count: 3 }, // harmless company that competes for beads
      ],
    },
    {
      // the preview: seen 'below' during step 0, in focus at the moment you win
      drop: 290,
      grow: 14,
      plants: 36,
      populations: [
        { species: 'grazer', count: 4 },
        { species: 'bacterium', count: 8, flock: true },
      ],
    },
  ],
};
