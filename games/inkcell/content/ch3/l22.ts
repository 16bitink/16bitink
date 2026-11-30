import type { LevelDef } from '../../src/level/types';

/**
 * Level 22, Bubbles: bubble columns are `lanes` (capsules a→b, half width
 * r): everything inside is carried towards b at `speed` player radii/s,
 * slower at the column's sides. A ride counts (goal 'ride', SimView.rides)
 * when you enter in the first 40% of a column and leave past 90% of it, so
 * swim in at the bottom and let it take you. Columns rise (towards -y, the
 * spring's surface) and are long: from the far side they also make a quick
 * way across the pool.
 */
export const L22: LevelDef = {
  id: 'ch3-22',
  number: 22,
  chapter: 3,
  name: 'Bubbles',
  intro: 'Bubble columns rush up through the spring. Swim in at the bottom and ride one to the top: four rides, and grow two steps.',
  goal: { kind: 'all', goals: [{ kind: 'ride', count: 4 }, { kind: 'grow', step: 2 }], text: 'Ride 4 bubble columns and grow two steps' },
  reward: { inks: ['madder'] },
  startStep: 0,
  lanes: [
    { a: { x: -140, y: 150 }, b: { x: -140, y: -150 }, r: 18, speed: 6 },
    { a: { x: 140, y: 150 }, b: { x: 140, y: -150 }, r: 18, speed: 6 },
    { a: { x: -205, y: 100 }, b: { x: -205, y: -110 }, r: 18, speed: 6 },
    { a: { x: 205, y: 100 }, b: { x: 205, y: -110 }, r: 18, speed: 6 },
  ],
  hazards: [{ x: 0, y: 190, r: 28, damage: 0.35 }, { x: 0, y: -200, r: 26, damage: 0.35 }],
  steps: [
    {
      drop: 240,
      grow: 30,
      plants: 46,
      nearHeat: 0.3,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'bell', count: 2, tier: 0 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 36,
      plants: 46,
      nearHeat: 0.3,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sulfur', count: 1, tier: 0 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 480,
      grow: 20,
      plants: 40,
      populations: [{ species: 'sulfur', count: 2 }, { species: 'nipper', count: 2 }],
    },
  ],
};
