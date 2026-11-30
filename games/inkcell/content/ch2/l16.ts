import type { LevelDef } from '../../src/level/types';

/**
 * Level 16, Night Pool: the second half of chapter 2's twist. A `dark` twist
 * covers the whole level: the scene draws the water dark outside a pool of
 * light `light` player radii round you (SimView.dark), and the bot sees only
 * what is lit. Glowbugs (dinoflagellates) flash blue for 2 s when anything
 * bumps them: a light source (SimView.dark.sources) that shows you the way,
 * but a flash that lights you also lets hunters see you at full range
 * (otherwise they see only 60% as far in the dark). A Glowbug carries the
 * jet II mutation (it starts at the lower left; the edge arrow points to it).
 */
export const L16: LevelDef = {
  id: 'ch2-16',
  number: 16,
  chapter: 2,
  name: 'Night Pool',
  intro: 'Night falls on the pool. Only a little light goes with you, and the Glowbugs flash when bumped: handy, but hunters see the flash too.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'jet' }, { kind: 'grow', step: 2 }], text: 'Find the jet in the dark, take it from a Glowbug, grow two steps' },
  startStep: 0,
  expects: ['plates', 'jet'],
  divide: { meals: 200 },
  twists: [{ kind: 'dark', light: 2.4 }],
  rocks: [{ x: 100, y: 60, r: 20 }, { x: -120, y: -40, r: 22 }, { x: 40, y: -150, r: 18 }, { x: -200, y: 160, r: 28 }],
  steps: [
    {
      drop: 230,
      grow: 56,
      plants: 22,
      diatoms: 3,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'dinoflagellate', count: 8, respawn: 14 },
        { species: 'nipper', count: 3, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'jet', tier: 2, carrier: 'dinoflagellate', at: { x: -150, y: 110 } }],
    },
    {
      drop: 330,
      grow: 66,
      plants: 24,
      diatoms: 4,
      populations: [
        { species: 'bacterium', count: 5, flock: true },
        { species: 'dinoflagellate', count: 8, tier: 1, respawn: 14 },
        { species: 'comb', count: 2, tier: 0, respawn: 10 },
        { species: 'stalker', count: 2, respawn: 16 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 460,
      grow: 20,
      plants: 40,
      populations: [{ species: 'dinoflagellate', count: 8 }, { species: 'stalker', count: 1 }, { species: 'comb', count: 2 }],
    },
  ],
};
