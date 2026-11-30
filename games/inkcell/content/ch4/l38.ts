import type { LevelDef } from '../../src/level/types';

/**
 * Level 38, Crystal Maze: five cracks (markers, each lit by a shaft) lie round the pond, to be reached in order.
 * Ice crystals grow in from the edge while you swim (`ice`), solid like weeds, so the straight way closes and you
 * must wind round them.
 */
export const L38: LevelDef = {
  id: 'ch4-38',
  number: 38,
  chapter: 4,
  name: 'Crystal Maze',
  intro: 'Ice crystals sprout across the pond. Wind between them from crack to crack, all the way round.',
  goal: { kind: 'all', goals: [{ kind: 'reach', count: 5 }, { kind: 'grow', step: 1 }], text: 'Reach the five cracks in order, round the growing ice, and grow a step' },
  startStep: 0,
  expects: ['feelers', 'toxin'],
  twists: [{ kind: 'cold', slow: 0.65 }, { kind: 'dark', light: 3 }],
  shafts: [
    { x: 0, y: 0, r: 62 },
    { x: -130, y: -120, r: 52 },
    { x: 80, y: -170, r: 52 },
    { x: 215, y: 20, r: 54 },
    { x: 90, y: 160, r: 54 },
    { x: -175, y: 95, r: 52 },
  ],
  markers: [{ x: -130, y: -120, r: 28 }, { x: 80, y: -170, r: 28 }, { x: 215, y: 20, r: 30 }, { x: 90, y: 160, r: 30 }, { x: -175, y: 95, r: 30 }],
  ice: [
    { points: [{ x: -250, y: 10 }, { x: -170, y: 10 }, { x: -100, y: -20 }], r: 8, from: 10, until: 70 },
    { points: [{ x: -20, y: -260 }, { x: -20, y: -190 }, { x: -40, y: -130 }], r: 8, from: 20, until: 90 },
    { points: [{ x: 250, y: 150 }, { x: 190, y: 130 }, { x: 150, y: 90 }], r: 8, from: 30, until: 110 },
    { points: [{ x: -110, y: 255 }, { x: -80, y: 190 }, { x: -30, y: 140 }], r: 8, from: 60, until: 140 },
  ],
  steps: [
    {
      drop: 280,
      grow: 64,
      plants: 80,
      snow: 26,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'euglena', count: 2, respawn: 12 },
        { species: 'frost', count: 2, chase: 3, respawn: 16 },
      ],
    },
    { drop: 350, grow: 20, plants: 24, snow: 24, populations: [{ species: 'euglena', count: 3 }, { species: 'frost', count: 2, chase: 3, respawn: 16 }] },
  ],
  reward: { eyes: ['brave'] },
};
