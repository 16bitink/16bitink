import type { LevelDef } from '../../src/level/types';

/**
 * Level 31, Under the Ice: chapter 4's first, its twist whole but gentle.
 * - `cold` twist: outside a light shaft everyone (you too) swims at `slow` × speed.
 * - `shafts`: circles of warm, lit water through cracks in the ice (SimView.shafts, also dark.sources kind
 *   'shaft'). Inside one you swim at full speed and `steps[].snow` snow algae grow (plant food, 1 meal; they wilt
 *   ~8 s after the light leaves them and regrow in a shaft). Shafts may drift (`to`, `period`) and fade (`from`, `until`).
 * - `dark` twist: everything outside your small pool of light and the shafts is dark (bots see only lit things);
 *   Frost Nippers (`lurk`) wait in the dark, lunge at you when you come close and never follow you into the light.
 * Plain beads in the dark are few: the light is the gift (fast, fed, safe), the dark the cost (slow, hunted).
 * The feelers I ring rides a Euglena: Euglenas swim to the light and eat its snow algae (they steal your food).
 */
export const L31: LevelDef = {
  id: 'ch4-31',
  number: 31,
  chapter: 4,
  name: 'Under the Ice',
  intro: 'Winter. Under the ice the water is cold and dark, but light falls through the cracks: warm water, and snow algae to eat.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'feelers' }, { kind: 'grow', step: 2 }], text: 'Take the Euglena’s mutation and grow two steps, light to light' },
  startStep: 0,
  divide: { meals: 200 },
  twists: [{ kind: 'cold', slow: 0.6 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 70 },
    { x: 160, y: -100, r: 60, to: { x: 130, y: -150 }, period: 90 },
    { x: -150, y: 110, r: 64 },
    { x: 60, y: 200, r: 56 },
    { x: 260, y: 160, r: 70, to: { x: 220, y: 210 }, period: 100 },
    { x: -260, y: -150, r: 70 },
  ],
  rocks: [{ x: -90, y: -140, r: 16, kind: 'ice' }, { x: 120, y: 60, r: 14, kind: 'ice' }],
  steps: [
    {
      drop: 240,
      grow: 52,
      plants: 10,
      snow: 26,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 3, respawn: 12 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
      rings: [{ part: 'feelers', tier: 1, carrier: 'euglena' }],
    },
    {
      drop: 340,
      grow: 62,
      plants: 12,
      snow: 30,
      populations: [
        { species: 'bacterium', count: 6, flock: true },
        { species: 'euglena', count: 3, respawn: 12 },
        { species: 'euglena', count: 3, tier: 0, respawn: 10 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
    },
    { drop: 460, grow: 20, plants: 30, snow: 20, populations: [{ species: 'euglena', count: 4 }, { species: 'frost', count: 2 }] },
  ],
  reward: {},
};
