import type { LevelDef } from '../../src/level/types';

/**
 * Level 35, Closing Ice: `ice` crystals grow from the edge of the pond (points[0] on the edge) between `from` and
 * `until` seconds, solid like weeds, closing passages while you grow three steps.
 */
export const L35: LevelDef = {
  id: 'ch4-35',
  number: 35,
  chapter: 4,
  name: 'Closing Ice',
  intro: 'The ice is growing. Crystals reach in from the edge and close the way. Grow before the pond shuts.',
  goal: { kind: 'grow', step: 3, text: 'Grow three steps before the ice closes the way' },
  startStep: 0,
  expects: ['feelers', 'toxin'],
  twists: [{ kind: 'cold', slow: 0.6 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 66 },
    { x: -160, y: -90, r: 60, to: { x: -110, y: -150 }, period: 80 },
    { x: 170, y: 90, r: 62 },
    { x: -80, y: 190, r: 58 },
  ],
  ice: [
    { points: [{ x: 250, y: -150 }, { x: 120, y: -60 }, { x: 60, y: 60 }], r: 12, from: 20, until: 100 },
    { points: [{ x: -250, y: 120 }, { x: -130, y: 60 }, { x: -60, y: -20 }], r: 12, from: 40, until: 130 },
    { points: [{ x: 20, y: 280 }, { x: 40, y: 170 }, { x: 110, y: 110 }], r: 12, from: 60, until: 150 },
  ],
  steps: [
    {
      drop: 250,
      grow: 36,
      plants: 10,
      snow: 26,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 2, respawn: 12 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
    },
    { drop: 330, grow: 44, plants: 12, snow: 28, populations: [{ species: 'bacterium', count: 6, flock: true }, { species: 'euglena', count: 3, respawn: 12 }, { species: 'frost', count: 2, chase: 3, respawn: 16 }] },
    { drop: 420, grow: 50, plants: 14, snow: 28, populations: [{ species: 'bacterium', count: 6, flock: true }, { species: 'euglena', count: 3, respawn: 12 }, { species: 'frost', count: 2, chase: 3, respawn: 16 }] },
    { drop: 480, grow: 20, plants: 30, snow: 20, populations: [{ species: 'euglena', count: 3 }, { species: 'frost', count: 2 }] },
  ],
  reward: { patterns: ['frost'] },
};
