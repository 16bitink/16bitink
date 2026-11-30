import type { LevelDef } from '../../src/level/types';

/**
 * Level 11, Rock Pool: chapter 2's first. The look changes (sea water, sand
 * grains as boulders) before the twist does: no tide yet. Sand grains are
 * `rocks` (solid circles: everything slides round them). A Foram carries the
 * shell plates I ring: its armour is at the front only (plates III on its
 * nose, 60% off), so bite it from the side. Comb larvae are big, harmless
 * snacks once you are a step up; Glowbugs (dinoflagellates) only matter at
 * night. Diatoms appear as a teaser (any mouth eats them slowly, jaws crack them).
 * Carried-over design: chapterStart(2) (src/sim/presets.ts).
 */
export const L11: LevelDef = {
  id: 'ch2-11',
  number: 11,
  chapter: 2,
  name: 'Rock Pool',
  intro: 'A rock pool by the sea! Sand grains are boulders here. A Foram hides a mutation under its shell: bite it from the side.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'plates' }, { kind: 'grow', step: 2 }], text: 'Take the Foram’s mutation and grow two steps' },
  startStep: 0,
  divide: { meals: 200 }, // only the ring lights Divide, so the editor can add the plates
  rocks: [
    { x: 120, y: -40, r: 22 }, { x: -110, y: 70, r: 26 }, { x: 20, y: 150, r: 18 }, { x: -60, y: -140, r: 20 },
    { x: 230, y: 160, r: 34 }, { x: -250, y: -120, r: 30 },
  ],
  steps: [
    {
      drop: 230,
      grow: 60,
      plants: 46,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'foram', count: 1, respawn: 20 },
        { species: 'dinoflagellate', count: 4 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'plates', tier: 1, carrier: 'foram' }],
    },
    {
      drop: 330,
      grow: 76,
      plants: 46,
      diatoms: 4,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'comb', count: 3, tier: 0, respawn: 10 }, // step-0 combs: big snacks now
        { species: 'foram', count: 2 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 460,
      grow: 20,
      plants: 40,
      populations: [{ species: 'comb', count: 3 }, { species: 'foram', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
