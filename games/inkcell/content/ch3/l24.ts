import type { LevelDef } from '../../src/level/types';

/**
 * Level 24, Bell Garden: Bell cells sit on springy stalks along the crust.
 * Anchored, they whirl beads in and snap shut 2.2 s when touched, so the
 * sucker must drain one while it is open (goal 'drain': sucker pops and
 * swallows, counted in SimView.drains). A cell grown back from a stalk keeps
 * the garden stocked (respawn). The sucker I ring (from L21) is already
 * worn (`expects`); a Bell carries Sucker II (ring goal).
 */
export const L24: LevelDef = {
  id: 'ch3-24',
  number: 24,
  chapter: 3,
  name: 'Bell Garden',
  intro: 'Bell cells whirl food in on springy stalks and snap shut when touched. Slip in between them and drain six with your sucker.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'sucker' }, { kind: 'drain', count: 6 }, { kind: 'grow', step: 2 }], text: 'Drain six cells, take the sucker from a glowing Bell, and grow two steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['sucker'],
  hazards: [
    { x: 0, y: -170, r: 28, damage: 0.35 },
    { x: -190, y: 110, r: 26, damage: 0.35 },
  ],
  weeds: [
    { kind: 'crust', points: [{ x: -200, y: -100 }, { x: -110, y: -170 }, { x: -20, y: -150 }], r: 10 },
    { kind: 'crust', points: [{ x: 90, y: 160 }, { x: 180, y: 90 }, { x: 205, y: 0 }], r: 10 },
    { kind: 'crust', points: [{ x: -170, y: 40 }, { x: -140, y: 150 }], r: 10 },
  ],
  steps: [
    {
      drop: 240,
      grow: 40,
      plants: 42,
      nearHeat: 0.3,
      mats: 8,
      rings: [{ part: 'sucker', tier: 2, carrier: 'bell' }],
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'bell', count: 4, tier: 0, respawn: 10 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 50,
      plants: 44,
      nearHeat: 0.3,
      mats: 10,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'bell', count: 4, tier: 0, respawn: 10 },
        { species: 'sulfur', count: 1, tier: 0 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 480,
      grow: 20,
      plants: 40,
      populations: [{ species: 'bell', count: 4, tier: 0, respawn: 10 }, { species: 'sulfur', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
