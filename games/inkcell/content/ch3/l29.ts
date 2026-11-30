import type { LevelDef } from '../../src/level/types';

/**
 * Level 29, Boiling Point: the last level before Mossy and the hardest of the
 * chapter: every vent erupts on a fast beat (every 10 s, staggered, so
 * something is always about to blow), mats grow only beside them, bubble
 * columns offer a way out, and Sparkers, Sulfur blobs and a Darter pack share
 * the water on the way up. Goal: eat twenty mat cells and grow three steps.
 * A Sparker carries sucker III (ring goal).
 */
export const L29: LevelDef = {
  id: 'ch3-29',
  number: 29,
  chapter: 3,
  name: 'Boiling Point',
  intro: 'Every vent erupts, one after another. Eat from the crust between blasts, ride the bubbles out, and grow three steps.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'sucker' }, { kind: 'eat', count: 20, food: 'mat' }, { kind: 'grow', step: 3 }], text: 'Eat twenty mat cells, take the sucker from a Sparker, and grow three steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['shock'],
  hazards: [
    { x: -120, y: -80, r: 28, damage: 0.27, beat: { every: 10, offset: 4 } },
    { x: 130, y: 20, r: 30, damage: 0.27, beat: { every: 10, offset: 7 } },
    { x: -20, y: 150, r: 26, damage: 0.27, beat: { every: 10, offset: 10 } },
    { x: 60, y: -150, r: 24, damage: 0.27, beat: { every: 10, offset: 13 } },
  ],
  lanes: [
    { a: { x: -190, y: 90 }, b: { x: -190, y: -50 }, r: 16, speed: 6 },
    { a: { x: 200, y: 80 }, b: { x: 200, y: -40 }, r: 16, speed: 6 },
  ],
  weeds: [
    { kind: 'crust', points: [{ x: -190, y: -150 }, { x: -120, y: -150 }], r: 9 },
    { kind: 'crust', points: [{ x: 180, y: -80 }, { x: 160, y: 10 }], r: 9 },
    { kind: 'crust', points: [{ x: 50, y: 130 }, { x: -60, y: 190 }], r: 9 },
    { kind: 'crust', points: [{ x: 10, y: -50 }, { x: 90, y: -100 }], r: 9 },
  ],
  steps: [
    {
      drop: 240,
      grow: 46,
      plants: 42,
      nearHeat: 0.6,
      mats: 7,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'sparker', count: 1, respawn: 14 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 56,
      plants: 44,
      nearHeat: 0.6,
      mats: 8,
      rings: [{ part: 'sucker', tier: 3, carrier: 'sparker' }],
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sparker', count: 2, respawn: 14 },
        { species: 'bell', count: 2, tier: 0 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 420,
      grow: 64,
      plants: 46,
      nearHeat: 0.6,
      mats: 8,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'darter', count: 3, respawn: 25 },
        { species: 'sulfur', count: 1, tier: 1 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 520,
      grow: 20,
      plants: 40,
      populations: [{ species: 'sulfur', count: 2 }, { species: 'darter', count: 3 }],
    },
  ],
};
