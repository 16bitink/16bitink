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
  intro: 'A drop of puddle water, and you: a speck. Swim towards the green beads and eat. Keep an eye on the glowing cell.',
  goal: {
    kind: 'all',
    text: 'Eat 25 green beads, grow a step, take the whip tail',
    goals: [
      { kind: 'eat', count: 25, food: 'plant' },
      { kind: 'grow', step: 1 },
      { kind: 'ring', part: 'whip' },
    ],
  },
  reward: { inks: ['moss'] }, // parts only ever drop from a cell (owner, 2026-11-30)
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
      // the first mutation: Speck can't kill yet, so once this glowing Grazer is on screen a Nipper darts in,
      // pops it in front of you and swims off (it never touches you); the whip tail drops for you to take
      rings: [{ part: 'whip', tier: 1, carrier: 'grazer', killer: 'nipper', at: { x: 55, y: -35 } }],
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
