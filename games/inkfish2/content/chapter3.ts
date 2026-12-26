import { CHAPTER_3B } from './chapter3b';
import type { LevelDef } from '../src/levels/types';

/**
 * Chapter 3, a sea under ice. You play the Icebreaker: a dash up smashes thin ice, ice as hard as rock is a floor to slide over,
 * and icicles freeze the hunters they fall on. The rule of chapter 1 holds: every closed place opens just by growing.
 */
export const CHAPTER_3: readonly LevelDef[] = [
  {
    id: 'c3-ice-door', number: 21, name: 'Ice Door', biome: 'ice', goal: { kind: 'grow' }, full: 3,
    brief: 'You are an Icebreaker now. Eat and grow to size 3.', tip: 'Dash up to smash the ice. Thicker ice needs a bigger fish.',
    world: { left: -44, right: 48, bottom: -24, top: 9 }, surface: 6.5, sky: 16, weather: 'aurora', start: [-29, -1],
    ground: [[-44, -3], [-31, -8.5], [-16, -7.5], [-2, -11], [12, -9], [24, -9.5], [36, -7], [48, -2]],
    masses: [[-15, -0.6, 3.6, 1.4], [30, -0.4, 3.8, 1.5]],
    roots: [{ path: [[2, -14], [3.4, -3], [2.8, 7.2]], r: 3, tip: 1.6 }],
    ice: [{ from: -40, to: -21, need: 1 }, { from: -14, to: 1, need: 2 }, { from: 5, to: 15.4, need: 2 }, { from: 31, to: 44, need: 1 }],
    caves: [{ path: [[-9, -8], [-8, -16], [2, -17.4]], r: 1.7 }, { path: [[3, -17.4], [5, -17.4]], r: 2.8 }],
    crystals: [{ x: -8.6, y: -12.4, r: 1.8, need: 3 }], currents: [], walls: [{ x: 2.8, need: 2 }],
    pearls: [[4.6, -17.8], [43, -0.6], [-37, 9.6]], predators: [{ x: 21, y: -3, size: 0.85 }],
  },
  {
    id: 'c3-long-slide', number: 22, name: 'The Long Slide', biome: 'ice', goal: { kind: 'lanterns', at: [[-55, -2], [2, -2], [55, -2]] }, full: 4,
    brief: 'Slide over the frozen shelves and touch the 3 sleeping ice stars. Grow to size 4.', tip: 'Leap onto the ice and you slide. Dash on the ice to hop.',
    world: { left: -68, right: 70, bottom: -29, top: 9 }, surface: 6.5, sky: 16, weather: 'halo', start: [-42, -1],
    ground: [[-68, -3], [-56, -8], [-38, -9], [-30, 5.9], [-15, 5.9], [-7, -11], [9, -12], [16, 5.9], [33, 5.9], [40, -9], [54, -8], [70, -3]],
    masses: [[-53, 1.6, 3.4, 1.4], [49, 1, 3.8, 1.5]],
    ice: [{ from: -31.5, to: -13.5, need: 9 }, { from: 14.5, to: 34.5, need: 9 }, { from: 56, to: 66, need: 3 }],
    caves: [{ path: [[0, -9], [-1, -18.5], [9, -21]], r: 1.8 }, { path: [[11, -21], [14, -21]], r: 3.1 }],
    crystals: [{ x: -0.6, y: -14.6, r: 1.8, need: 3 }], currents: [],
    walls: [{ x: -22.5, need: 1, wide: 9 }, { x: 24.5, need: 1, wide: 10 }],
    pearls: [[13.6, -21.6], [61, 0.4], [1, 11.2]], raiders: [2, 46], predators: [{ x: -48, y: -4.6, size: 0.85 }, { x: 4, y: 1, size: 0.95 }, { x: 45, y: -4, size: 1.1 }],
  },
  {
    id: 'c3-falling-ice', number: 23, name: 'Falling Ice', biome: 'ice', goal: { kind: 'hunt' }, full: 4,
    brief: 'Three marked fish are too big for you. Freeze them, eat them and grow to size 4.', tip: 'Icicles fall when you swim below them. Lure a hunter after you: a frozen fish can be eaten at any size.',
    world: { left: -62, right: 64, bottom: -34, top: 9 }, surface: 6.5, sky: 16, weather: 'aurora', start: [-48, -1],
    ground: [[-62, -3], [-49, -8], [-34, -11], [-18, -10.5], [-2, -12], [14, -11], [30, -10.5], [46, -8], [64, -2]],
    masses: [[-23, 1.8, 9.6, 2.1], [24, 1.8, 9.6, 2.1], [48, -0.5, 3.6, 1.4]],
    ice: [{ from: -58, to: -40, need: 2 }, { from: 40, to: 60, need: 3 }],
    caves: [
      { path: [[-6, -10], [-7, -19], [-3, -23]], r: 2 }, { path: [[-3, -24], [13, -24]], r: 4.6 }, { path: [[15, -23], [20, -17], [20, -9]], r: 2 },
    ],
    crystals: [{ x: -6.7, y: -15, r: 2, need: 3 }, { x: 20, y: -14.4, r: 2, need: 3 }], currents: [],
    icicles: [[-29.5, -4], [-25, -4], [-20.5, -4], [-16, -4], [17.5, -4], [22, -4], [26.5, -4], [31, -4], [-1, -23], [3.4, -23], [7.8, -23], [12, -23]],
    pearls: [[14.6, -26.4], [57, 1], [2, 11.2]],
    predators: [{ x: -23, y: -5.2, size: 1.12, marked: true }, { x: 24, y: -5.2, size: 1.18, marked: true }, { x: 5, y: -24, size: 1.15, marked: true }, { x: 0, y: 2.5, size: 0.85 }],
  },
  ...CHAPTER_3B,
];
