import type { LevelDef } from '../../src/level/types';

/**
 * Level 40, Hydra (boss). Grow one step while the Hydra waits 'below', then it rises, rooted to the ice in a
 * wide shaft of light. Boss `hydra`: `tentacles` arms reaching `reach` × its radius (BossView.tentacles). In turns
 * the arm nearest you sweeps its zone (± `arc` rad) for `cycle.sweep` s (pose 'sweeping'; it grabs: a heart and
 * thrown off), with `cycle.rest` s between turns (pose 'idle'). Resting arms are harmless. A toxin cloud touching
 * an arm curls it up for `curl` s; with every arm curled (pose 'curled') the body takes bites (BossView.weak).
 * The cold slows you outside the light.
 */
export const L40: LevelDef = {
  id: 'ch4-40',
  number: 40,
  chapter: 4,
  name: 'Hydra',
  intro: 'A polite Hydra, rooted to the ice. Its arms grab whatever they sweep (sorry!). A puff of toxin makes an arm curl up.',
  goal: { kind: 'boss', text: 'Curl every arm with toxin, then bite the Hydra' },
  startStep: 0,
  twists: [{ kind: 'cold', slow: 0.65 }],
  shafts: [{ x: 0, y: 0, r: 175 }, { x: -230, y: -170, r: 60 }, { x: 220, y: 180, r: 60 }],
  steps: [
    {
      drop: 240,
      grow: 55,
      plants: 20,
      snow: 22,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'euglena', count: 2, respawn: 12 },
      ],
    },
    {
      drop: 330,
      grow: 99,
      plants: 30,
      snow: 16,
      populations: [{ species: 'bacterium', count: 10, flock: true }],
    },
  ],
  boss: {
    kind: 'hydra',
    step: 1,
    hp: 8,
    scale: 3, // 3 x 16 = 48 wu; arms reach 1.8 x 48 = 86 wu past the body
    x: 0,
    y: 0,
    tentacles: 5,
    reach: 1.8,
    arc: 0.7,
    curl: 26,
    cycle: { sweep: 3, rest: 2.5, open: 8 },
  },
  reward: { trims: ['frost'] },
};
