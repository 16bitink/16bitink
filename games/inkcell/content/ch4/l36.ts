import type { LevelDef } from '../../src/level/types';

/**
 * Level 36, Lost Euglena: an `escort` goal. `escorts` lists where lost Euglenas wait in the dark (behaviour
 * 'escort', CellView.act 'lost'; the scene shows an edge arrow to them, as for loose rings). Swim within ~4.5 of
 * your radii and one follows you (act 'follow', it keeps up with you); lead it into a lit shaft and it is saved
 * (act 'saved'). Swim off more than ~13 radii and it is lost again; Frost Nippers hunt it too, and if they pop it,
 * it waits at home again 3 s later. Your mouths never eat it. A toxin cloud repels hunters (they steer round
 * clouds) and a full dose (0.6 s inside) poisons them: sick 8 s, slow and harmless. The toxin II ring rides a Euglena
 * waiting in the dark.
 */
export const L36: LevelDef = {
  id: 'ch4-36',
  number: 36,
  chapter: 4,
  name: 'Lost Euglena',
  intro: 'Two little Euglenas lost their way in the dark. Find them and lead them back to the light, past the Frost Nippers.',
  goal: { kind: 'all', goals: [{ kind: 'escort' }, { kind: 'ring', part: 'toxin' }], text: 'Lead both lost Euglenas to the light and take the toxin from a Euglena in the dark' },
  startStep: 0,
  divide: { meals: 200 },
  twists: [{ kind: 'cold', slow: 0.6 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 66 },
    { x: -70, y: -180, r: 60, to: { x: 30, y: -190 }, period: 80 },
    { x: 200, y: -50, r: 60 },
  ],
  escorts: [{ x: -190, y: 70 }, { x: 140, y: 170 }],
  rocks: [{ x: -110, y: 130, r: 16, kind: 'ice', roll: 0.4 }, { x: 90, y: -110, r: 14, kind: 'ice', roll: 0.4 }],
  steps: [
    {
      drop: 260,
      grow: 70,
      plants: 10,
      snow: 22,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 2, respawn: 12 },
        { species: 'frost', count: 3, chase: 4, respawn: 14 },
      ],
      rings: [{ part: 'toxin', tier: 2, carrier: 'euglena', at: { x: -40, y: 205 } }],
    },
    { drop: 360, grow: 20, plants: 20, snow: 24, populations: [{ species: 'frost', count: 3, tier: 0, chase: 4 }, { species: 'euglena', count: 2 }] },
  ],
  reward: {},
};
