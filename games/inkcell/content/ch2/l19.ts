import type { LevelDef } from '../../src/level/types';

/**
 * Level 19, Spring Tide: the hardest of chapter 2 before Zoe. Night (a small
 * pool of light, Glowbugs that flash) and the strongest tide of the chapter
 * together: the flood washes in diatoms you cannot see until they are close,
 * and Stalkers charge out of the dark with the flow. Sand grains give lee.
 * A Glowbug carries the eyespot III mutation.
 */
export const L19: LevelDef = {
  id: 'ch2-19',
  number: 19,
  chapter: 2,
  name: 'Spring Tide',
  intro: 'A spring tide under a new moon: the strongest flow of the year, and no light but your own. Hug the sand grains and follow the Glowbugs.',
  goal: { kind: 'all', goals: [{ kind: 'survive', seconds: 150, in: 'dark' }, { kind: 'ring', part: 'eyespot' }, { kind: 'grow', step: 2 }], text: 'Survive the spring-tide night, take the eyespot from a Glowbug, grow two steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['plates', 'jet'],
  twists: [
    { kind: 'current', mode: 'tide', angle: 0.5, strength: 3.0, period: 40, phase: 0.05, brings: 7 },
    { kind: 'dark', light: 2.6 },
  ],
  rocks: [
    { x: 80, y: 30, r: 22 }, { x: -100, y: -50, r: 24 }, { x: 10, y: 130, r: 20 }, { x: -170, y: 110, r: 28 },
    { x: 190, y: -100, r: 30 }, { x: -50, y: -160, r: 22 },
  ],
  steps: [
    {
      drop: 260,
      grow: 64,
      plants: 30,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 7, flock: true },
        { species: 'dinoflagellate', count: 8, respawn: 14 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
        { species: 'stalker', count: 1, respawn: 20 },
      ],
      rings: [{ part: 'eyespot', tier: 3, carrier: 'dinoflagellate' }],
    },
    {
      drop: 350,
      grow: 82,
      plants: 32,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 5, flock: true },
        { species: 'dinoflagellate', count: 8, tier: 1, respawn: 14 },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'stalker', count: 2, respawn: 16 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 460,
      grow: 20,
      plants: 40,
      populations: [{ species: 'dinoflagellate', count: 8 }, { species: 'stalker', count: 1 }, { species: 'comb', count: 2 }],
    },
  ],
};
