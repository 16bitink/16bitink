import type { LevelDef } from '../../src/level/types';

/**
 * Level 32, Moving Light: the shafts drift. Each shaft swings from (x, y) to `to` and back once a `period`
 * (smooth, `phase` = where in the swing it starts), so the warm water moves and the snow algae left behind wilt
 * in the dark. An `eat` goal with food 'snow' counts snow algae only; plain beads in the dark are scarce.
 */
export const L32: LevelDef = {
  id: 'ch4-32',
  number: 32,
  chapter: 4,
  name: 'Moving Light',
  intro: 'Clouds pass over the ice and the light moves with them. Follow it: the snow algae grow only in the light.',
  goal: { kind: 'eat', count: 65, food: 'snow', text: 'Eat 65 snow algae as the light moves' },
  startStep: 0,
  expects: ['feelers'],
  twists: [{ kind: 'cold', slow: 0.55 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 66, to: { x: 120, y: 90 }, period: 60 },
    { x: -140, y: -60, r: 60, to: { x: -40, y: -170 }, period: 70, phase: 0.3 },
    { x: 150, y: -120, r: 56, to: { x: -60, y: 160 }, period: 90, phase: 0.6 },
  ],
  steps: [
    {
      drop: 250,
      grow: 60,
      plants: 8,
      snow: 14,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 3, respawn: 12 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
    },
    { drop: 360, grow: 20, plants: 20, snow: 16, populations: [{ species: 'euglena', count: 3 }, { species: 'frost', count: 2 }] },
  ],
  reward: { inks: ['sepia'] },
};
