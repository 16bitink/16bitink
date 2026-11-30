import type { LevelDef } from '../../src/level/types';

/**
 * Level 28, Chimney: the spring's bubble columns are laid out as a staircase
 * up the pool: each column's top is a short swim from the next one's foot,
 * so riding all five climbs from the muddy bottom to the hot top. A ride
 * counts when you enter in the first 40% of a column and leave past 90%.
 * Vents sit between the columns, so a missed ride costs heat. Reward: the
 * starry eye look.
 */
export const L28: LevelDef = {
  id: 'ch3-28',
  number: 28,
  chapter: 3,
  name: 'Chimney',
  intro: 'The bubble columns climb the spring like stairs. Ride all five, bottom to top, and grow two steps.',
  goal: { kind: 'all', goals: [{ kind: 'ride', count: 5 }, { kind: 'grow', step: 2 }], text: 'Ride five bubble columns up the chimney and grow two steps' },
  reward: { eyes: ['starry'] },
  startStep: 0,
  lanes: [
    { a: { x: -185, y: 120 }, b: { x: -185, y: 40 }, r: 16, speed: 6 },
    { a: { x: -110, y: 70 }, b: { x: -110, y: -10 }, r: 16, speed: 6 },
    { a: { x: -30, y: 10 }, b: { x: -30, y: -70 }, r: 16, speed: 6 },
    { a: { x: 55, y: -40 }, b: { x: 55, y: -120 }, r: 16, speed: 6 },
    { a: { x: 140, y: -80 }, b: { x: 140, y: -160 }, r: 16, speed: 6 },
  ],
  hazards: [
    { x: -60, y: 140, r: 28, damage: 0.3 },
    { x: 80, y: 90, r: 28, damage: 0.3 },
    { x: 200, y: -20, r: 24, damage: 0.3, beat: { every: 16, offset: 10 } },
  ],
  steps: [
    {
      drop: 240,
      grow: 36,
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
      grow: 40,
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
