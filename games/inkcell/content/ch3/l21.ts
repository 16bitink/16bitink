import type { LevelDef } from '../../src/level/types';

/**
 * Level 21, Warm Water: chapter 3's first, its twist at its gentlest. Hot
 * plumes over vents are `hazards` (circles here): inside one you lose
 * `damage` hearts a second (no hurt flash, no knockback; respawn and grow
 * invulnerability protect you). `nearHeat` 0.45 grows 45% of the beads (and
 * mats) just outside the plumes: the best food is a small risk. Crust walls
 * are weeds with kind 'crust' (solid like algae, drawn as rock); `mats`
 * keeps that many mat-cell beads on them (any mouth, 1 meal). No eruptions
 * yet (no `beat`). The sucker I ring rides a lazy Sulfur blob.
 */
export const L21: LevelDef = {
  id: 'ch3-21',
  number: 21,
  chapter: 3,
  name: 'Warm Water',
  intro: 'A warm spring. Hot plumes rise from the vents: they sting while you are inside, but food grows thickest round them.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'sucker' }, { kind: 'grow', step: 2 }], text: 'Take the Sulfur blob’s mutation and grow two steps beside the vents' },
  startStep: 0,
  divide: { meals: 200 },
  hazards: [
    { x: 110, y: -60, r: 30, damage: 0.35 },
    { x: -120, y: 80, r: 34, damage: 0.35 },
    { x: 60, y: 170, r: 26, damage: 0.35 },
  ],
  weeds: [
    { kind: 'crust', points: [{ x: -230, y: -160 }, { x: -130, y: -190 }, { x: -40, y: -170 }], r: 10 },
    { kind: 'crust', points: [{ x: 180, y: 90 }, { x: 250, y: 20 }], r: 10 },
  ],
  steps: [
    {
      drop: 240,
      grow: 60,
      plants: 42,
      nearHeat: 0.45,
      mats: 10,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'sulfur', count: 1, tier: 0, scale: 0.8 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'sucker', tier: 1, carrier: 'sulfur' }],
    },
    {
      drop: 340,
      grow: 74,
      plants: 42,
      nearHeat: 0.45,
      mats: 12,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sulfur', count: 1, tier: 0 },
        { species: 'bell', count: 3, tier: 0 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 480,
      grow: 20,
      plants: 40,
      populations: [{ species: 'sulfur', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
