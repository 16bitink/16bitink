import type { LevelDef } from '../../src/level/types';

/**
 * Level 15, Against the Tide: three shell markers lie upstream (the tide
 * flows towards +x, the markers are at -x), to be reached in order (`reach`;
 * SimView markers, next one numbered). A strong tide (2.6 radii/s, the
 * player swims ~3.7) makes the swim a push: go in the slack, creep up the
 * lee of the sand grains. Each flood washes diatoms in for the climb.
 * A Comb larva carries the whip III mutation; the win card has the spots pattern.
 */
export const L15: LevelDef = {
  id: 'ch2-15',
  number: 15,
  chapter: 2,
  name: 'Against the Tide',
  intro: 'Three shell markers lie upstream. Reach them in order. The tide pushes you back: swim in the slack, and creep from sand grain to sand grain.',
  goal: { kind: 'all', goals: [{ kind: 'reach', count: 3 }, { kind: 'ring', part: 'whip' }, { kind: 'grow', step: 2 }], text: 'Reach the three markers, take the whip from a Comb larva, grow two steps' },
  reward: { patterns: ['spots'] },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['plates', 'jet'],
  twists: [{ kind: 'current', mode: 'tide', angle: 0, strength: 2.6, period: 36, phase: 0.05, brings: 6 }],
  rocks: [
    { x: -60, y: 30, r: 20 }, { x: -130, y: -50, r: 22 }, { x: -190, y: 70, r: 24 }, { x: -20, y: -90, r: 18 },
    { x: 100, y: 60, r: 26 }, { x: -100, y: 140, r: 20 }, { x: 150, y: -120, r: 28 },
  ],
  markers: [{ x: -90, y: -10, r: 24 }, { x: -170, y: -110, r: 26 }, { x: -230, y: 20, r: 28 }],
  steps: [
    {
      drop: 260,
      grow: 70,
      plants: 40,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'dinoflagellate', count: 3 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 80,
      plants: 40,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'whip', tier: 3, carrier: 'comb', carrierTier: 0 }],
    },
    {
      drop: 460,
      grow: 20,
      plants: 40,
      populations: [{ species: 'comb', count: 2 }, { species: 'nipper', count: 1 }],
    },
  ],
};
