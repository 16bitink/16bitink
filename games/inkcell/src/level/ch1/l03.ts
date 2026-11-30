import type { LevelDef } from '../types';

/**
 * Level 3, The Ring: one Puffball carries the jaws ring. Speck has no
 * weapon, so the lesson is the zoom-out: grow two steps and the step-0
 * Puffball (1.5 x 10 = 15 wu) is under 0.6 of your radius (25.6 wu), goes
 * 'fading' and any mouth swallows it, ring and all. Its spikes hurt until
 * then (0.45 'danger' to the bot; 1 heart per sting).
 */
export const L03: LevelDef = {
  id: 'ch1-3',
  number: 3,
  chapter: 1,
  name: 'The Mutation',
  intro: 'A Puffball carries a mutation. Grow until it is a snack, then swallow it and take the mutation.',
  goal: { kind: 'ring', part: 'jaws', text: 'Grow big enough to swallow the Puffball, take its jaws mutation' },
  startStep: 0,
  steps: [
    {
      drop: 210,
      grow: 34,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'puffball', count: 2 },
      ],
      // the carrier is one extra Puffball of this step (never replaced)
      rings: [{ part: 'jaws', tier: 1, carrier: 'puffball' }],
    },
    {
      drop: 300,
      grow: 38,
      plants: 50,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
      ],
    },
    {
      // the ring step: the carrier fades here; small drop so it is never far
      drop: 340,
      grow: 30,
      plants: 34,
      populations: [
        { species: 'grazer', count: 3 },
        { species: 'puffball', count: 2 },
      ],
    },
  ],
};
