import type { LevelDef } from '../../src/level/types';

/**
 * Level 23, Sparkers: they drift and zap everything within 2.6 of their
 * radii every 3.2 s (CellView.act 'charging' glows for the last 0.9 s, then
 * 'zap'): 1 heart if you are in reach, other cells are stunned 1 s. Bite a
 * Sparker right after it zaps; a Shock stun resets its beat. One carries the
 * shock I ring. Vents erupt on a slow `beat` here (warn 1.5 s, then a
 * 1.2 s blast that pushes out to 1.8 × the plume and burns): the eruption's
 * first taste before Level 25.
 */
export const L23: LevelDef = {
  id: 'ch3-23',
  number: 23,
  chapter: 3,
  name: 'Sparkers',
  intro: 'Sparkers zap everything near them on a beat. Watch them glow, wait for the zap, then bite. One carries the shock mutation.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'shock' }, { kind: 'grow', step: 2 }], text: 'Take the shock mutation from a Sparker and grow two steps' },
  startStep: 0,
  divide: { meals: 200 },
  hazards: [
    { x: 130, y: 90, r: 28, damage: 0.35, beat: { every: 16, offset: 9 } },
    { x: -140, y: -70, r: 28, damage: 0.35, beat: { every: 16, offset: 17 } },
  ],
  weeds: [{ kind: 'crust', points: [{ x: -60, y: 180 }, { x: 70, y: 200 }], r: 10 }],
  steps: [
    {
      drop: 240,
      grow: 56,
      plants: 44,
      nearHeat: 0.35,
      mats: 6,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'sparker', count: 2, respawn: 12 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'shock', tier: 1, carrier: 'sparker' }],
    },
    {
      drop: 340,
      grow: 66,
      plants: 44,
      nearHeat: 0.35,
      mats: 8,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sparker', count: 2, respawn: 12 },
        { species: 'bell', count: 2, tier: 0 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 480,
      grow: 20,
      plants: 40,
      populations: [{ species: 'sparker', count: 2 }, { species: 'sulfur', count: 1 }],
    },
  ],
};
