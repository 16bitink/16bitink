/** The Drowned Forest for friends, levels 11 to 20: pools between roots so tall that nobody gets over them without help. Plain data. */
import { HUNTER_SIZE } from '../party/rules';
import type { Point, Root } from '../levels/types';
import type { CoopLevel } from './levels';

const COMMON = {
  size: 'small', goal: { kind: 'grow' }, surface: 6.5, sky: 21, currents: [], biome: 'forest', paid: true, full: 5,
} as const satisfies Partial<CoopLevel>;
const hunters = (...at: readonly Point[]): CoopLevel['predators'] => at.map(([x, y]) => ({ x, y, size: HUNTER_SIZE }));
/** A root that no plain leap clears, but a bubble spring and the High leap do. `x` is where its top is, `foot` how deep it begins. */
const tall = (x: number, foot: number): Root => ({ path: [[x - 0.4, foot], [x + 0.2, -3], [x - 0.2, 4], [x, 11.2]], r: 2.3, tip: 1.6 });

export const DROWNED_FOREST: readonly CoopLevel[] = [
  {
    // Whoever is over first helps the other from there. The second root wants the friend to stay behind and dive.
    ...COMMON, id: 't-the-breathing-roots', number: 11, name: 'The Breathing Roots', begin: 2, few: 1,
    brief: 'The springs only blow while a friend stays at their plate. One holds, the other rides over the root and helps from there.', tip: 'One of you stays at the plate, the other swims into the bubbles!',
    world: { left: -88, right: 112, bottom: -40, top: 9 }, weather: 'canopy', start: [-76, 0],
    ground: [[-88, -7], [-72, -12], [-56, -14], [-40, -12], [-28, -12], [-10, -15], [2, -13], [14, -12], [28, -16], [40, -14], [47, -9], [60, -9], [64, 21], [74, 21], [79, -12], [94, -15], [112, -6]],
    masses: [[-52, -1.4, 4.6, 1.8], [94, 1.6, 4, 1.6]],
    roots: [tall(-28, -15), tall(14, -15), tall(44, -17), { path: [[-13, -17], [-12, -8], [-6, -4.6]], r: 1.2, tip: 0.6 }],
    caves: [
      { path: [[-60, -12.6], [-64, -22], [-55, -27]], r: 2 }, { path: [[27, -14.6], [26, -24], [20, -31]], r: 2 }, { path: [[-2, -13], [2, -23], [-7, -28]], r: 1.9 },
      { path: [[33, -14.6], [34.4, -20], [39, -24], [47, -25.4], [58, -25.4], [68, -23.6], [76, -18], [82, -12]], r: 2.3 },
    ],
    crystals: [], walls: [{ x: -28, need: 1, spring: true }, { x: 14, need: 1, spring: true }, { x: 44, need: 1, spring: true }],
    springs: [{ x: -32.8, y: -12, half: 1.6 }, { x: -23.2, y: -12.4, half: 1.6 }, { x: 9.2, y: -12.6, half: 1.6 }, { x: 18.8, y: -13, half: 1.6 }, { x: 39.2, y: -14.4, half: 1.6 }, { x: 48.8, y: -9, half: 1.6 }],
    breaths: [{ springs: [0, 1], plates: [[-67, -6], [27, 0]] }, { springs: [2, 3], plates: [[-55, -27], [27, 0]] }, { springs: [4, 5], plates: [[20, -31]] }],
    gates: [{ x: 56, y: -25.4, r: 2.6, plates: [], key: [56, -4] }],
    vents: [[-80, -9], [90, -14]], predators: hunters([1, -5], [92, -8]), crabs: [{ x: -46, y: -12, size: 0.5 }, { x: 88, y: -12, size: 0.66 }],
    pearls: [[-66, 10.4], [-7, -28], [104, -4]], exit: [96, -4], gifts: [],
    homes: [[-76, 0], [-80, 2.6], [-72, 3.6], [-78, -4], [-71, -3], [-82, -1]],
  },
  {
    // One seed sinks and has to be lifted, the other rises and has to be taken down.
    ...COMMON, id: 't-the-heavy-seed', number: 12, name: 'The Heavy Seed', begin: 3, few: 1,
    brief: 'These seeds are too heavy for one. Swim close to it, both of you, and take it to its nest. One sinks when you let go, the other floats away.', tip: 'Keep together! The seed follows two of you.',
    world: { left: -92, right: 88, bottom: -44, top: 9 }, weather: 'fireflies', start: [-80, 0],
    ground: [[-92, -7], [-76, -13], [-60, -15], [-42, -13], [-37, -12], [-32, 21], [-22, 21], [-17, -13], [0, -17], [18, -16], [32, -13], [37, 21], [47, 21], [52, -13], [68, -16], [88, -7]],
    masses: [[17, -2.6, 4.6, 1.9], [68, 1, 4.4, 1.7]],
    roots: [{ path: [[-56, -18], [-54.6, -7], [-50, -1.4]], r: 1.7, tip: 0.8 }, { path: [[24, -18], [23, -9], [28, -5]], r: 1.2, tip: 0.6 }],
    caves: [
      { path: [[-40, -6], [-14, -6]], r: 2.2 }, { path: [[29, -6], [55, -6]], r: 2.2 },
      { path: [[-66, -13], [-71, -24], [-63, -31]], r: 2.7 }, { path: [[-62, -31], [-56, -31]], r: 3.6 },
      { path: [[1, -15], [-5, -25], [4, -33]], r: 2.7 }, { path: [[6, -34], [12, -34]], r: 3.7 }, { path: [[16, -14], [22, -23], [32, -26]], r: 1.9 },
    ],
    gates: [{ x: -27, y: -6, r: 2.5, plates: [], seed: { at: [-56, -32], nest: [-44, -11.4] } }, { x: 42, y: -6, r: 2.5, plates: [], seed: { at: [10, 4.6], nest: [12, -35.4], floats: true } }],
    crystals: [{ x: -4.4, y: -24, r: 3, need: 5, ram: true }], vents: [[-84, -10], [70, -15]], predators: hunters([24, 2], [66, -8]),
    crabs: [{ x: -74, y: -12, size: 0.5 }, { x: 60, y: -14, size: 0.66 }], pearls: [[-68, 10.4], [32, -26], [80, -5]], exit: [74, -4],
    gifts: [{ id: 'ram', at: [-8, 0] }],
    homes: [[-80, 0], [-84, 2.6], [-76, 3.6], [-82, -4], [-75, -4], [-86, -1]],
  },
  {
    // The leaper opens the way from the other side, twice. The second time the breaker has to be let in to get at the pearl.
    ...COMMON, id: 't-over-the-roots', number: 13, name: 'Over the Roots', begin: 3, few: 1,
    brief: 'High leap takes only one of you over the tall roots. Find the plate on the other side and let your friend in. The pearl of the door is in the closed pool.', tip: 'Who can leap goes first and makes the springs blow!',
    world: { left: -86, right: 108, bottom: -44, top: 9 }, weather: 'storm', start: [-74, 0],
    ground: [[-86, -7], [-70, -13], [-54, -15], [-40, -12], [-28, -12], [-14, -15], [4, -17], [20, -14], [30, -12], [38, -10], [56, -10], [60, 21], [70, 21], [75, -12], [90, -15], [108, -6]],
    masses: [[-52, 0.2, 4.6, 1.8], [2, -4, 5, 2], [90, 1.6, 4, 1.6]],
    roots: [tall(-28, -15), tall(36, -15), { path: [[-66, -16], [-65, -8], [-60, -5.4]], r: 1.1, tip: 0.6 }],
    caves: [
      { path: [[-57, -13.6], [-61, -23], [-51, -28]], r: 1.9 }, { path: [[49, -9], [46.6, -18], [54, -24]], r: 2.1 },
      { path: [[14, -14.6], [16.6, -22], [22, -29], [30, -33.4], [40, -35], [52, -35], [62, -32], [70, -24], [75, -17], [79, -12]], r: 2.4 },
    ],
    walls: [{ x: -28, need: 1, spring: true, high: true }, { x: 36, need: 1, spring: true, high: true }],
    springs: [{ x: -32.8, y: -12, half: 1.6 }, { x: -23.2, y: -12.4, half: 1.6 }, { x: 31.2, y: -11.4, half: 1.6 }, { x: 40.8, y: -10, half: 1.6 }],
    // The way back is always open, so nobody is ever shut in.
    breaths: [{ springs: [0], plates: [[13, 2]] }, { springs: [2], plates: [[54, -3]] }],
    gates: [{ x: 40, y: -35, r: 2.7, plates: [], key: [54, -24] }],
    crystals: [{ x: 47, y: -17, r: 2.5, need: 5, ram: true }], vents: [[-78, -10], [92, -14]], predators: hunters([-4, -10], [90, -8]),
    crabs: [{ x: -46, y: -11.6, size: 0.5 }, { x: 84, y: -12, size: 0.66 }], pearls: [[-70, 10.4], [-51, -28], [101, -4]], exit: [92, -4],
    gifts: [{ id: 'leap', at: [-60, 2] }, { id: 'ram', at: [-10, 2] }],
    homes: [[-74, 0], [-78, 2.6], [-70, 3.6], [-76, -4], [-69, -3], [-80, -1]],
  },
];
