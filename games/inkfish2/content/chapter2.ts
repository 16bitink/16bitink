import { CHAPTER_2B } from './chapter2b';
import type { LevelDef } from '../src/levels/types';

/**
 * Chapter 2, a flooded forest of giant trees. Roots shut pools in, so you travel by leaping: you play the Skipper here, a fish made for the air.
 * The rule of chapter 1 holds: every closed place opens just by growing.
 */
export const CHAPTER_2: readonly LevelDef[] = [
  {
    id: 'c2-green-door', number: 11, name: 'Green Door', biome: 'forest', goal: { kind: 'grow' }, full: 3,
    brief: 'You are a Skipper now, a fish that loves to leap. Eat and grow to size 3.', tip: 'Water you cannot swim to may be one jump away. Leap over the root on the right.',
    world: { left: -38, right: 46, bottom: -22, top: 9 }, surface: 6.5, sky: 16, weather: 'canopy', start: [-26, -2],
    ground: [[-38, -4], [-26, -8.5], [-10, -7.5], [2, -11], [14, -9], [26, -8.5], [34, -5], [46, -3]],
    masses: [],
    roots: [
      { path: [[1, -14], [2.5, -4], [1.5, 6], [2, 18]], r: 3.6, tip: 2.8 },
      { path: [[-21, -11], [-18, -2.5], [-12, 1.2], [-6, 0.4]], r: 1.2, tip: 0.6 }, { path: [[9, -12], [12, -4.6], [18, -2.2], [23, -4.4]], r: 1.1, tip: 0.6 },
      { path: [[27, -11], [30, -2], [31, 6.8]], r: 1.8, tip: 1.3 },
    ],
    caves: [{ path: [[-5, -4.4], [9, -4.4]], r: 1.8 }, { path: [[1.6, -4], [1.4, 2.4]], r: 1.7 }, { path: [[16, -8], [17.5, -15], [26, -15.8]], r: 1.7 }],
    crystals: [], currents: [], walls: [{ x: 31, need: 1 }],
    pearls: [[1.4, 2.6], [26.4, -15.8], [40, -0.5], [-29, 10.6]], predators: [{ x: 17, y: 1.5, size: 0.95 }],
  },
  {
    id: 'c2-over-the-root', number: 12, name: 'Over the Root', biome: 'forest', goal: { kind: 'lanterns', at: [[-47, -2], [38, -2], [60, -2]] }, full: 4,
    brief: 'Leap into the 3 closed pools and touch the sleeping flower in each. Grow to size 4.', tip: 'Hold up at the surface to hop out. Dash there to leap your highest.',
    world: { left: -62, right: 72, bottom: -27, top: 9 }, surface: 6.5, sky: 16, weather: 'fireflies', start: [-15, 1],
    ground: [[-62, -4], [-46, -7.5], [-36, -7], [-20, -11], [0, -9], [20, -12], [32, -7.5], [44, -7.5], [54, -7], [72, -4]],
    masses: [],
    roots: [
      { path: [[-26, -13], [-29, -3], [-30, 6.6]], r: 1.9, tip: 1.3 }, { path: [[23, -14], [27, -3], [27.6, 8]], r: 2, tip: 1.3 }, { path: [[47, -10], [49, 0], [49, 8.6]], r: 1.8, tip: 1.2 },
      { path: [[-17, -12], [-13, -5], [-5, -1.6], [2, -3.6]], r: 1.3, tip: 0.6 }, { path: [[10, -13], [13, -5], [19, 0.6]], r: 1.2, tip: 0.6 },
      { path: [[-54, -8], [-52, -1], [-46, 1.6], [-40, 0]], r: 1, tip: 0.6 },
    ],
    caves: [{ path: [[-1, -8], [-2, -17], [-13, -19.5]], r: 1.8 }, { path: [[-14, -19.5], [-16, -19.5]], r: 3 }],
    crystals: [{ x: -1.8, y: -13.4, r: 1.8, need: 3 }], currents: [],
    walls: [{ x: -30, need: 1 }, { x: 27.6, need: 1 }, { x: 49, need: 1 }],
    pearls: [[-57, 0], [-16, -20], [66, 0.5], [38, 11.2]], raiders: [8], predators: [{ x: 8, y: -1.5, size: 0.95 }, { x: -50, y: -4.6, size: 0.95 }, { x: 60, y: 1, size: 1.25 }],
  },
  {
    id: 'c2-bubble-springs', number: 13, name: 'Bubble Springs', biome: 'forest', goal: { kind: 'rays', count: 5 }, full: 4,
    brief: 'Ride the bubble springs into the sky and catch 5 frillwings. Grow to size 4.', tip: 'A spring throws you higher than any leap, even over the tallest root.',
    world: { left: -58, right: 62, bottom: -29, top: 9 }, surface: 6.5, sky: 21, weather: 'canopy', start: [-46, -3],
    ground: [[-58, -6], [-42, -11], [-26, -9.5], [-10, -12.5], [4, -11], [16, -12.5], [30, -10], [44, -14], [62, -7]],
    masses: [[33, -2, 3.6, 1.5]],
    roots: [
      { path: [[-21, -13], [-18.4, -2], [-17.6, 7.4]], r: 1.9, tip: 1.3 }, { path: [[5, -15], [7.4, 0], [8, 10.6]], r: 2.5, tip: 1.6 },
      { path: [[-39, -13], [-37, -5], [-41, -1.2]], r: 1.1, tip: 0.6 }, { path: [[21, -14], [23, -6], [27, -4.4]], r: 1.2, tip: 0.6 }, { path: [[50, -12], [51, -3], [56, 0.4]], r: 1.2, tip: 0.7 },
    ],
    caves: [{ path: [[42, -12.5], [44, -21], [33, -22.5]], r: 1.8 }, { path: [[32, -22.5], [30, -22.5]], r: 3 }],
    crystals: [{ x: 43.2, y: -17.4, r: 1.8, need: 3 }], currents: [],
    walls: [{ x: -17.6, need: 1 }, { x: 8, need: 1, spring: true }],
    springs: [{ x: -30, y: -10.5, half: 1.5 }, { x: 1.6, y: -12, half: 1.5 }, { x: 14.6, y: -13, half: 1.5 }, { x: 40, y: -13, half: 1.5 }],
    pearls: [[-30, 14], [30, -23], [-53, -2], [-9, -9]], raiders: [-4, 40], predators: [{ x: -9, y: -4, size: 0.95 }, { x: 28, y: 2, size: 1.25 }, { x: 47, y: -5, size: 0.95 }],
  },
  ...CHAPTER_2B,
];
