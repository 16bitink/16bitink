import type { LevelDef } from '../../src/level/types';

/**
 * Level 27, The Crust: the mat cells grow on the crust and the crust sits
 * beside the vents, so each meal is a small risk. Goal 'eat' food 'mat'
 * counts mat beads eaten (any mouth, 1 meal each). Crust strands wrap round
 * three vents (two of them erupt slowly); nearHeat 0.85 puts most mats and
 * beads just outside the plumes. A Sulfur blob carries jet III (ring goal).
 */
export const L27: LevelDef = {
  id: 'ch3-27',
  number: 27,
  chapter: 3,
  name: 'The Crust',
  intro: 'The mat cells grow on the crust, right beside the vents. Eat thirty of them and mind the heat.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'jet' }, { kind: 'eat', count: 30, food: 'mat' }], text: 'Eat thirty mat cells and take the jet from a glowing Sulfur blob' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  hazards: [
    { x: -120, y: -80, r: 30, damage: 0.22 },
    { x: 130, y: 20, r: 30, damage: 0.22, beat: { every: 15, offset: 8 } },
    { x: -20, y: 150, r: 28, damage: 0.22, beat: { every: 15, offset: 15 } },
  ],
  weeds: [
    { kind: 'crust', points: [{ x: -200, y: -150 }, { x: -120, y: -170 }, { x: -50, y: -120 }], r: 9 },
    { kind: 'crust', points: [{ x: -190, y: -20 }, { x: -170, y: -90 }], r: 9 },
    { kind: 'crust', points: [{ x: 180, y: -80 }, { x: 200, y: 0 }, { x: 170, y: 90 }], r: 9 },
    { kind: 'crust', points: [{ x: 70, y: 110 }, { x: 40, y: 190 }, { x: -60, y: 205 }], r: 9 },
    { kind: 'crust', points: [{ x: 40, y: -60 }, { x: 90, y: -120 }], r: 9 },
  ],
  steps: [
    {
      drop: 240,
      grow: 40,
      plants: 34,
      nearHeat: 0.85,
      mats: 5,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 46,
      plants: 34,
      nearHeat: 0.85,
      mats: 6,
      rings: [{ part: 'jet', tier: 3, carrier: 'sulfur' }],
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sulfur', count: 1, tier: 0 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 440,
      grow: 20,
      plants: 34,
      nearHeat: 0.85,
      mats: 7,
      populations: [{ species: 'sulfur', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
