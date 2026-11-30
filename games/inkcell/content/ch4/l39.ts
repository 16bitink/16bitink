import type { LevelDef } from '../../src/level/types';

/**
 * Level 39, Deep Freeze: the whole chapter at once and colder. Drifting shafts, Sun-animalcules basking in them,
 * Frost Nippers in the dark, ice crystals closing in, and the toxin III ring riding a Euglena. Goal: take the ring from the Euglena, spend 40 s in the light and grow two steps.
 */
export const L39: LevelDef = {
  id: 'ch4-39',
  number: 39,
  chapter: 4,
  name: 'Deep Freeze',
  intro: 'The deepest cold of the winter. The light drifts, the stars bask in it, the Nippers wait and the ice closes in. Find the last toxin mutation.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'toxin' }, { kind: 'light', seconds: 25 }, { kind: 'grow', step: 2 }], text: 'Take the toxin from a Euglena, spend 25 seconds in the light and grow two steps' },
  startStep: 0,
  expects: ['feelers', 'toxin'],
  divide: { meals: 200 },
  twists: [{ kind: 'cold', slow: 0.5 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 64, to: { x: 40, y: 50 }, period: 90 },
    { x: 150, y: -100, r: 60, to: { x: 110, y: -160 }, period: 80 },
    { x: -150, y: 110, r: 62, to: { x: -100, y: 160 }, period: 100, phase: 0.4 },
    { x: -190, y: -150, r: 58 },
    { x: 220, y: 150, r: 60, to: { x: 170, y: 200 }, period: 90 },
  ],
  ice: [
    { points: [{ x: -260, y: 20 }, { x: -170, y: 10 }, { x: -110, y: -30 }], r: 8, from: 20, until: 120 },
    { points: [{ x: 260, y: -20 }, { x: 190, y: 10 }, { x: 150, y: 60 }], r: 8, from: 30, until: 130 },
  ],
  rocks: [{ x: -90, y: -140, r: 16, kind: 'ice', roll: 0.4 }, { x: 120, y: 60, r: 14, kind: 'ice', roll: 0.4 }],
  steps: [
    {
      drop: 260,
      grow: 54,
      plants: 50,
      snow: 26,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'heliozoa', count: 2, tier: 0, scale: 0.9, respawn: 0 },
        { species: 'euglena', count: 3, respawn: 12 },
        { species: 'frost', count: 3, chase: 4, respawn: 14 },
      ],
      rings: [{ part: 'toxin', tier: 3, carrier: 'euglena', at: { x: 70, y: -45 } }], // starts near you: in the cold dark a far one was never found
    },
    {
      drop: 350,
      grow: 62,
      plants: 50,
      snow: 28,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'heliozoa', count: 2, respawn: 0 },
        { species: 'euglena', count: 3, tier: 0, respawn: 10 },
        { species: 'frost', count: 3, chase: 4, respawn: 14 },
      ],
    },
    { drop: 460, grow: 20, plants: 40, snow: 20, populations: [{ species: 'heliozoa', count: 1 }, { species: 'euglena', count: 3 }, { species: 'frost', count: 2 }] },
  ],
  reward: {},
};
