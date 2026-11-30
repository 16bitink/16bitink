import type { LevelDef } from '../../src/level/types';

/**
 * Level 25, Eruption: the vents all erupt on a beat (rumble 1.5 s, then a
 * 1.2 s blast that pushes out to 1.8 x the plume and burns). Three vents
 * are staggered by `offset` so something is always about to blow, and the
 * best food grows round them (nearHeat). Three growth steps in a row, with
 * the plumes' own heat on top. Reward: the scales pattern.
 */
export const L25: LevelDef = {
  id: 'ch3-25',
  number: 25,
  chapter: 3,
  name: 'Eruption',
  intro: 'The vents rumble, then blow. Feed beside them, but be gone when the ground shakes. Grow three steps.',
  goal: { kind: 'grow', step: 3, text: 'Grow three steps while the vents erupt' },
  reward: { patterns: ['scales'] },
  startStep: 0,
  hazards: [
    { x: 110, y: -70, r: 28, damage: 0.3, beat: { every: 14, offset: 6 } },
    { x: -130, y: 60, r: 30, damage: 0.3, beat: { every: 14, offset: 11 } },
    { x: 40, y: 150, r: 26, damage: 0.3, beat: { every: 14, offset: 16 } },
    { x: -60, y: -150, r: 24, damage: 0.3, beat: { every: 14, offset: 3 } },
  ],
  weeds: [
    { kind: 'crust', points: [{ x: -220, y: -110 }, { x: -160, y: -190 }], r: 10 },
    { kind: 'crust', points: [{ x: 190, y: 60 }, { x: 150, y: 150 }], r: 10 },
  ],
  steps: [
    {
      drop: 240,
      grow: 52,
      plants: 44,
      nearHeat: 0.5,
      mats: 8,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 330,
      grow: 62,
      plants: 46,
      nearHeat: 0.5,
      mats: 8,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sulfur', count: 1, tier: 0 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 420,
      grow: 72,
      plants: 46,
      nearHeat: 0.5,
      mats: 8,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sulfur', count: 2, tier: 1 },
        { species: 'bell', count: 2, tier: 0 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 520,
      grow: 20,
      plants: 40,
      populations: [{ species: 'sulfur', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
