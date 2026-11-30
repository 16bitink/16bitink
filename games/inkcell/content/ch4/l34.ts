import type { LevelDef } from '../../src/level/types';

/**
 * Level 34, Frost Nippers: a `poison` goal. Frost Nippers lurk in the dark and lunge when you come close; a full
 * toxin dose (0.6 s inside a cloud) makes one sick for 8 s. The toxin I ring is already worn (`expects`); the feelers II mutation rides a Euglena.
 * Two shafts stay lit all level: the light is the refuge (Frost Nippers never enter it) and the food; swim out,
 * pass a still lurker close and puff the cloud from your back vent onto it, then back to the light.
 */
export const L34: LevelDef = {
  id: 'ch4-34',
  number: 34,
  chapter: 4,
  name: 'Frost Nippers',
  intro: 'Slow, tough Frost Nippers wait in the dark and nip. Swim past three of them and puff your toxin on them. A Euglena carries a new mutation.',
  goal: { kind: 'all', goals: [{ kind: 'poison', species: 'frost', count: 3 }, { kind: 'ring', part: 'feelers' }], text: 'Poison three Frost Nippers, take the feelers from a Euglena' },
  startStep: 0,
  expects: ['feelers', 'toxin'],
  divide: { meals: 200 },
  twists: [{ kind: 'cold', slow: 0.85 }, { kind: 'dark', light: 3 }],
  shafts: [{ x: 0, y: 0, r: 64 }, { x: 150, y: -70, r: 46, to: { x: 120, y: 90 }, period: 70 }],
  steps: [
    {
      drop: 250,
      grow: 60,
      plants: 70,
      snow: 6,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 2, respawn: 12 },
        { species: 'frost', count: 5, chase: 4, respawn: 8 },
      ],
      rings: [{ part: 'feelers', tier: 2, carrier: 'euglena' }],
    },
    { drop: 340, grow: 20, plants: 70, snow: 6, populations: [{ species: 'euglena', count: 2 }, { species: 'frost', count: 5, chase: 4, respawn: 8 }] },
  ],
  reward: {},
};
