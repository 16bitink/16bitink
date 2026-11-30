import type { LevelDef } from '../../src/level/types';

/**
 * Level 33, Sun Stars: Sun-animalcules (Heliozoa, behaviour `catch`) bask in the light. Their long thin arms
 * reach HELIO.reach own radii (CellView.reach): touch them and you are caught (a heart, held slow 1.2 s; Dash
 * breaks free), then the arms rest a moment. Here the toxin I ring rides a Euglena in a shaft they drift into; once
 * you wear the gland, a cloud on their arms shuts them for 7 s (act 'shut').
 */
export const L33: LevelDef = {
  id: 'ch4-33',
  number: 33,
  chapter: 4,
  name: 'Sun Stars',
  intro: 'Spiky Sun-animalcules bask in the light with long, thin, sticky arms. A Euglena among them carries the toxin mutation.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'toxin' }, { kind: 'grow', step: 2 }], text: 'Take the toxin from a Euglena past the Sun-animalcules and grow two steps' },
  startStep: 0,
  expects: ['feelers'],
  divide: { meals: 200 },
  twists: [{ kind: 'cold', slow: 0.6 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 64 },
    { x: 150, y: -70, r: 70 },
    { x: -140, y: 120, r: 62, to: { x: -90, y: 160 }, period: 80 },
    { x: -150, y: -150, r: 58 },
    { x: 240, y: 170, r: 70 },
  ],
  steps: [
    {
      drop: 240,
      grow: 50,
      plants: 10,
      snow: 26,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'heliozoa', count: 3, tier: 0, scale: 0.9, respawn: 0 },
        { species: 'euglena', count: 2, respawn: 12 },
        { species: 'frost', count: 1, chase: 3, respawn: 16 },
      ],
      rings: [{ part: 'toxin', tier: 1, carrier: 'euglena', at: { x: 160, y: -70 } }],
    },
    {
      drop: 340,
      grow: 60,
      plants: 12,
      snow: 30,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'heliozoa', count: 1, respawn: 0 },
        { species: 'euglena', count: 3, tier: 0, respawn: 10 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
    },
    { drop: 460, grow: 20, plants: 30, snow: 20, populations: [{ species: 'heliozoa', count: 2 }, { species: 'euglena', count: 3 }] },
  ],
  reward: {},
};
