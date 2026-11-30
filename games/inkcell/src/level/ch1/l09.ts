import type { LevelDef } from '../types';

/**
 * Level 9, Through the Weeds: algae strands (weeds) cross the drop. They
 * are solid: cells and beads slide along them, so a Nipper on your tail
 * can be lost round a strand, and food behind one is a longer swim. A
 * Grazer behind the long strand south of the start carries the eyespot
 * mutation (tier 2: you see further); eat it and grab the drop. Weeds are world units, so they look thinner as you grow
 * and the drop opens up new ones.
 */
export const L09: LevelDef = {
  id: 'ch1-9',
  number: 9,
  chapter: 1,
  name: 'Through the Weeds',
  intro: 'Algae strands block the way. A Grazer behind them carries an eyespot mutation: catch it and see further.',
  goal: {
    kind: 'all',
    text: 'Catch the Grazer behind the weeds for its eyespot, grow two steps',
    goals: [
      { kind: 'ring', part: 'eyespot' },
      { kind: 'grow', step: 2 },
    ],
  },
  startStep: 0,
  expects: ['jaws', 'spike', 'whip'],
  divide: { meals: 200 }, // the ring lights it: the editor can swap in the tier-2 eyespot
  weeds: [
    { points: [{ x: -150, y: 85 }, { x: -60, y: 102 }, { x: 40, y: 92 }, { x: 140, y: 108 }], r: 7 }, // the long strand: the carrier starts behind it
    { points: [{ x: -50, y: -80 }, { x: -95, y: -115 }, { x: -105, y: -160 }], r: 6 },
    { points: [{ x: 70, y: -55 }, { x: 125, y: -90 }, { x: 175, y: -85 }], r: 6 },
    { points: [{ x: -270, y: 10 }, { x: -195, y: -30 }, { x: -205, y: -120 }], r: 9 },
    { points: [{ x: 215, y: 135 }, { x: 260, y: 60 }, { x: 330, y: 30 }], r: 9 },
    { points: [{ x: 70, y: 250 }, { x: -20, y: 300 }, { x: -120, y: 290 }], r: 10 },
    { points: [{ x: 120, y: -260 }, { x: 40, y: -330 }], r: 10 },
  ],
  steps: [
    {
      drop: 230,
      grow: 36,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 2, chase: 4, respawn: 12 },
      ],
      rings: [{ part: 'eyespot', tier: 2, carrier: 'grazer', at: { x: 0, y: 165 } }],
    },
    {
      drop: 360,
      grow: 42,
      plants: 54,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 4, respawn: 12 },
        { species: 'puffball', count: 1 },
      ],
    },
    {
      drop: 470,
      grow: 16,
      plants: 48,
      populations: [
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 3 },
      ],
    },
  ],
};
