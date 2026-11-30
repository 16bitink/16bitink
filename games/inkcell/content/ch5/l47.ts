import type { LevelDef } from '../../src/level/types';

/**
 * Level 47, Into the Deep: the lake goes dark as you sink. Two markers: the first lies far down in the dark
 * (south), the second back up near where you started (down and back, `reach` 2, in order). The `dark` twist
 * leaves a small pool of light round you; feelers (SimView.pointerTo) point the way. Hunters rise from the
 * depth: Frost Nippers lunge from the dark. Reward: the glowing eyes look.
 */
export const L47: LevelDef = {
  id: 'ch5-47',
  number: 47,
  chapter: 5,
  name: 'Into the Deep',
  intro: 'The lake goes dark below. Sink to the marker in the deep, then swim back up to the light.',
  goal: { kind: 'all', goals: [{ kind: 'reach', count: 2 }, { kind: 'grow', step: 1 }], text: 'Reach the deep marker, come back up to the second, and grow a step' },
  startStep: 0,
  divide: { meals: 22 },
  colony: { start: 3 },
  twists: [{ kind: 'dark', light: 3.5 }],
  markers: [{ x: 0, y: 190, r: 30 }, { x: -10, y: -60, r: 30 }],
  steps: [
    {
      drop: 280,
      grow: 80,
      plants: 44,
      plantRespawn: 3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
        { species: 'flea', count: 2, tier: 0, respawn: 10 },
      ],
    },
    {
      drop: 360,
      grow: 20,
      plants: 44,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
        { species: 'copepod', count: 2, chase: 3, respawn: 14 },
      ],
    },
  ],
  reward: { eyes: ['glowing'] },
};
