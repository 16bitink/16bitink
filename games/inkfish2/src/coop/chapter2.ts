/** The Drowned Forest for friends, levels 11 to 20: pools between roots so tall that nobody gets over them without help. Plain data. */
import { HUNTER_SIZE } from '../party/rules';
import type { Point, Root } from '../levels/types';
import type { CoopLevel } from './levels';

const COMMON = {
  size: 'small', goal: { kind: 'grow' }, surface: 6.5, sky: 21, currents: [], biome: 'forest', paid: true, full: 5,
} as const satisfies Partial<CoopLevel>;
const hunters = (...at: readonly Point[]): CoopLevel['predators'] => at.map(([x, y]) => ({ x, y, size: HUNTER_SIZE }));
/** So big that even a full-grown fish is a meal, or nobody would have to lead them away. */
const guards = (...at: readonly Point[]): CoopLevel['predators'] => at.map(([x, y]) => ({ x, y, size: 1.5 }));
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
  {
    // One has the light, the other has to touch. Then the same with a leap out of the water, and with a door that the light has to be held through.
    ...COMMON, id: 't-the-night-garden', number: 14, name: 'The Night Garden', begin: 3, few: 1,
    brief: 'Night buds only open in lantern light, and whoever has the light cannot wake them. Some hang above the water, and one sleeps behind a door that somebody has to hold.', tip: 'One shines, the other touches!',
    world: { left: -98, right: 120, bottom: -40, top: 9 }, weather: 'night', start: [-84, 0],
    ground: [[-98, -7], [-82, -13], [-64, -16], [-50, -13], [-45, -12], [-40, 21], [-30, 21], [-25, -12], [-10, -16], [6, -14], [17, -12], [22, 21], [32, 21], [37, -13], [52, -15], [64, -14], [73, -12], [78, 21], [88, 21], [93, -13], [106, -15], [120, -6]],
    masses: [[-56, 1.6, 4.6, 1.8]],
    roots: [{ path: [[-74, -17], [-73, -9], [-68, -5.4]], r: 1.2, tip: 0.6 }, { path: [[0, -18], [-1, -9], [3, -5.6]], r: 1.2, tip: 0.6 }],
    caves: [
      { path: [[-48, -6], [-22, -6]], r: 2.2 }, { path: [[14, -6], [40, -6]], r: 2.2 }, { path: [[70, -6], [96, -6]], r: 2.2 },
      { path: [[-66, -14], [-71, -24], [-65, -29]], r: 2.5 }, { path: [[-65, -29.4], [-60, -29.4]], r: 3.4 }, { path: [[-9, -14], [-13, -24], [-7, -29]], r: 2.5 }, { path: [[-7, -29.4], [-2, -29.4]], r: 3.4 }, { path: [[9, -13], [14, -22], [6, -28]], r: 1.9 },
      // The room behind the held door, the nook with its plate, and the gap between them that only light gets through.
      { path: [[43, -12], [42, -21], [47, -27], [60, -28]], r: 2.2 }, { path: [[67, -12], [66, -21.6]], r: 2.2 }, { path: [[66, -21.6], [60, -28]], r: 0.5 },
    ],
    gates: [
      { x: -35, y: -6, r: 2.5, plates: [], buds: [[-54, -12.6], [-62, -30], [-56, -2.4]] },
      { x: 27, y: -6, r: 2.5, plates: [], buds: [[-14, 10], [-3, -30], [9, 10.2]] },
      { x: 83, y: -6, r: 2.5, plates: [], buds: [[60.4, -27.4], [54, 10.2]] },
      { x: 42, y: -20.6, r: 2.7, hold: true, plates: [[47, -26.6], [65.8, -21.8]] },
    ],
    crystals: [], bare: [[-54, -13], [-62, -31], [-3, -31], [60.4, -29]], vents: [[-88, -10], [108, -14]], predators: hunters([-2, 1], [104, -9]), crabs: [{ x: -80, y: -12, size: 0.5 }, { x: 56, y: -13, size: 0.66 }],
    pearls: [[-76, 10.4], [6, -28], [114, -5]], exit: [106, -4], gifts: [{ id: 'lantern', at: [-68, 3] }],
    homes: [[-84, 0], [-88, 2.6], [-80, 3.4], [-86, -4], [-79, -3], [-92, -1]],
  },
  {
    // Eels strike across narrow passages. One friend draws them, first from the same passage, then from the one beside it, keeping level with the other.
    ...COMMON, id: 't-the-biting-roots', number: 15, name: 'The Biting Roots', begin: 3, few: 1,
    brief: 'Root eels strike at whoever swims past. While somebody who smells sweet is close, they want nobody else, and they smell it through rock too. Fetch the pearls of the doors.', tip: 'Keep level with your friend in the tunnel beside theirs!',
    world: { left: -100, right: 118, bottom: -46, top: 9 }, weather: 'storm', start: [-86, 0],
    ground: [[-100, -7], [-84, -13], [-66, -16], [-52, -13], [-47, -12], [-42, 21], [-32, 21], [-27, -12], [-12, -15], [6, -15], [19, -12], [24, 21], [34, 21], [39, -13], [52, -14], [64, -14], [71, -12], [76, 21], [86, 21], [91, -13], [104, -15], [118, -6]],
    masses: [[-62, 0.4, 5, 1.9], [-4, -1, 5.4, 2]],
    caves: [
      { path: [[-50, -6], [-24, -6]], r: 2.2 }, { path: [[16, -6], [42, -6]], r: 2.2 }, { path: [[68, -6], [94, -6]], r: 2.2 },
      { path: [[-78, -13], [-81, -21], [-75, -27.5]], r: 2.7 }, { path: [[-75, -27.5], [-52, -27.5]], r: 3 },
      { path: [[-18, -14], [-22, -22], [-19, -31]], r: 2.7 }, { path: [[-19, -32.5], [16, -32.5]], r: 2.9 }, { path: [[14, -13], [16, -20], [12, -23.6], [-10, -23.6]], r: 2.1 },
      { path: [[45, -13], [45, -39]], r: 2.9 }, { path: [[59, -13], [59, -38]], r: 2.3 },
    ],
    eels: [
      { x: -62, y: -27.5, toward: 90, reach: 5 }, { x: -10, y: -32.5, toward: 90, reach: 4.8 }, { x: -1, y: -32.5, toward: 90, reach: 4.8 }, { x: 8, y: -32.5, toward: 90, reach: 4.8 },
      { x: 45, y: -20, toward: 180, reach: 4.8 }, { x: 45, y: -26.5, toward: 180, reach: 4.8 }, { x: 45, y: -33, toward: 180, reach: 4.8 },
    ],
    gates: [{ x: -37, y: -6, r: 2.5, plates: [], key: [-53, -27.5] }, { x: 29, y: -6, r: 2.5, plates: [], key: [15.4, -32.5] }, { x: 81, y: -6, r: 2.5, plates: [], key: [45, -39] }],
    crystals: [], vents: [[-90, -10], [106, -14]], predators: hunters([106, -10], [54, -2]), crabs: [{ x: -58, y: -13, size: 0.5 }, { x: 98, y: -13, size: 0.66 }],
    pearls: [[-72, 10.4], [59, -38], [111, -5]], exit: [104, -4], gifts: [{ id: 'lure', at: [-70, 4] }],
    homes: [[-86, 0], [-90, 2.6], [-82, 3.4], [-88, -4], [-81, -3], [-94, -1]],
  },
  {
    // Each of two pictures shows half of the order, so both have to tell the other. The second time the shells are on both sides of the root too.
    ...COMMON, id: 't-the-tall-trunk', number: 16, name: 'The Tall Trunk', begin: 3, few: 1,
    brief: 'The picture of the shells is broken in two, and one half is behind the tall root. Once you have seen your half, its shells glow for everybody.', tip: 'Look at both halves, then touch the glowing shells!',
    world: { left: -90, right: 156, bottom: -44, top: 9 }, weather: 'moon', start: [-78, 0],
    ground: [[-90, -7], [-74, -13], [-58, -16], [-42, -12], [-28, -12], [-14, -15], [2, -13], [8, -12], [13, 21], [23, 21], [28, -12], [44, -15], [58, -14], [72, -12], [86, -15], [100, -12], [105, 21], [115, 21], [120, -13], [136, -15], [156, -6]],
    masses: [[-12, -5.4, 4.6, 1.7], [48, 1.4, 4.8, 1.9]],
    // The trunk itself, and its branch.
    roots: [tall(-28, -15), tall(72, -15), { path: [[-54, -20], [-53, -10], [-48, -4]], r: 2, tip: 0.9 }, { path: [[52, -18], [53, -9], [57, -5.4]], r: 1.4, tip: 0.7 }],
    caves: [
      { path: [[-66, -14], [-72, -23], [-65, -29]], r: 2.1 }, { path: [[88, -13.6], [92, -22], [85, -26]], r: 2.1 }, { path: [[40, -14], [36, -23], [43, -28]], r: 2.1 },
      { path: [[-44, -14], [-43, -24], [-34, -31], [-8, -33], [12, -31], [25, -24], [31, -17], [32, -12]], r: 2.3 },
      { path: [[62, -13], [60, -24], [66, -32], [86, -34], [106, -31], [117, -23], [124, -13]], r: 2.3 },
    ],
    walls: [{ x: -28, need: 1, spring: true, high: true }, { x: 72, need: 1, spring: true, high: true }],
    springs: [{ x: -32.8, y: -12, half: 1.6 }, { x: -23.2, y: -12.4, half: 1.6 }, { x: 67.2, y: -12.6, half: 1.6 }, { x: 76.8, y: -13, half: 1.6 }],
    breaths: [{ springs: [0], plates: [[3, -6]] }, { springs: [2], plates: [[99, -5]] }],
    gates: [
      { x: -4, y: -33, r: 2.7, plates: [], wall: { at: [-62, 2], also: [-14, 1], shells: [[-82, -5], [-64.6, -28.4], [-41, -8.6], [-44, 3.4]] } },
      { x: 90, y: -33.8, r: 2.7, plates: [], wall: { at: [36, -5], also: [90, 2], shells: [[60, 3.4], [98, 1.6], [42.4, -27.6], [85.4, -25.6]] } },
    ],
    crystals: [], vents: [[-82, -10], [138, -14]], predators: hunters([44, -10], [136, -9]), crabs: [{ x: -78, y: -11, size: 0.5 }, { x: 130, y: -13, size: 0.66 }],
    pearls: [[-72, 10.4], [3, 2.6], [149, -5]], exit: [138, -4], gifts: [{ id: 'leap', at: [-70, 4] }],
    homes: [[-78, 0], [-82, 2.6], [-75, 3.4], [-80, -3], [-72, -4], [-85, 0]],
  },
  {
    // One seed after the other: with it you sink into the first shaft, where the next one lies. Laid down, that one wakes the spring that leads on.
    ...COMMON, id: 't-the-seed-ferry', number: 17, name: 'The Seed Ferry', begin: 3, few: 1,
    brief: 'These springs blow so hard that nobody gets down their shafts. But two of you with a great seed are heavy enough! Lay it on the spring, and its water has to come out somewhere else.', tip: 'Hold the seed together and sink into the bubbles!',
    world: { left: -112, right: 82, bottom: -44, top: 9 }, weather: 'rain', start: [-98, 0],
    ground: [[-112, -7], [-98, -13], [-84, -15], [-66, -14], [-50, -15], [-30, -13], [-14, -12], [0, -15], [14, -13], [19, -12], [24, 21], [34, 21], [39, -13], [56, -15], [82, -6]],
    masses: [[-55, -1.4, 5, 1.9], [56, 2, 4.4, 1.7]],
    roots: [tall(-14, -15), { path: [[4, -18], [3, -9], [8, -5.6]], r: 1.2, tip: 0.6 }],
    caves: [
      { path: [[-95, -13], [-100, -22], [-94, -29]], r: 2.7 }, { path: [[-94, -30], [-87, -30]], r: 3.2 },
      { path: [[-73, -13], [-73, -32]], r: 3 }, { path: [[-73, -25], [-63, -25.4]], r: 2.7 }, { path: [[-62, -25.6], [-57, -25.6]], r: 3.4 },
      { path: [[-34, -13], [-34, -32]], r: 3 }, { path: [[-34, -25], [-45, -26]], r: 2.3 },
      { path: [[-3, -14], [1, -22], [10, -26]], r: 1.9 }, { path: [[16, -6], [42, -6]], r: 2.2 },
    ],
    walls: [{ x: -14, need: 1, spring: true }], springs: [{ x: -73, y: -34, half: 2.8 }, { x: -34, y: -34, half: 2.8 }, { x: -18.8, y: -13, half: 1.6 }, { x: -9.2, y: -13, half: 1.6 }],
    stoppers: [{ seed: { at: [-87.4, -30.6], nest: [-73, -32] }, shuts: [0], wakes: [] }, { seed: { at: [-57.6, -25.6], nest: [-34, -32], floats: true }, shuts: [1], wakes: [2] }],
    gates: [{ x: 29, y: -6, r: 2.5, plates: [], key: [-45, -26] }],
    crystals: [{ x: -98.4, y: -21, r: 3, need: 5, ram: true }], vents: [[-106, -9], [58, -14]], predators: hunters([-48, -9], [56, -9]), crabs: [{ x: -84, y: -14, size: 0.5 }, { x: 48, y: -13, size: 0.66 }],
    pearls: [[-90, 10.4], [10, -26], [76, -5]], exit: [62, -4], gifts: [{ id: 'ram', at: [-80, 3] }],
    homes: [[-98, 0], [-102, 2.6], [-94, 3.4], [-100, -4], [-92, -3], [-106, -1]],
  },
  {
    // The one with the light leads, the other keeps the way free: first of hunters, then of eels in the tunnel beside.
    ...COMMON, id: 't-the-long-night', number: 18, name: 'The Long Night', begin: 3, few: 0, guards: 2,
    brief: 'Glowflies follow the friend with the lantern, but they are afraid of hunters and eels. While one of you leads them home, somebody who smells sweet has to keep the way free.', tip: 'Swim slowly with the light, or the glowflies lose you!',
    world: { left: -86, right: 160, bottom: -46, top: 9 }, weather: 'fireflies', start: [-74, 0],
    ground: [[-86, -7], [-70, -13], [-54, -16], [-39, -13], [-34, -12], [-29, 21], [-19, 21], [-14, -13], [0, -17], [14, -16], [30, -17], [42, -13], [46, 21], [56, 21], [61, -12], [76, -15], [94, -15], [107, -12], [112, 21], [122, 21], [127, -13], [142, -15], [160, -6]],
    masses: [[-60, 2, 4, 1.6], [16, -3.6, 5, 1.9], [84, -1, 5.4, 2]],
    roots: [{ path: [[2, -19], [1, -11], [-2, -7.4]], r: 1.2, tip: 0.6 }],
    caves: [
      { path: [[-37, -8], [-11, -8]], r: 2.2 }, { path: [[39, -7], [64, -7]], r: 2.2 }, { path: [[-54, -14], [-60, -23], [-50, -28]], r: 2.2 }, { path: [[10, -14.5], [4, -23], [16, -27]], r: 1.9 }, { path: [[104, -6], [130, -6]], r: 2.2 },
      { path: [[70, -14], [66, -22], [69, -31]], r: 2.7 }, { path: [[69, -32.5], [104, -32.5]], r: 2.9 }, { path: [[102, -13], [104, -20], [100, -23.6], [78, -23.6]], r: 2.1 },
    ],
    eels: [{ x: 78, y: -32.5, toward: 90, reach: 4.8 }, { x: 87, y: -32.5, toward: 90, reach: 4.8 }, { x: 96, y: -32.5, toward: 90, reach: 4.8 }],
    gates: [
      { x: -24, y: -8, r: 2.5, plates: [], herd: { at: [-51, -27.4], home: [-41, -11.8], count: 3, follows: true } },
      { x: 51, y: -7, r: 2.5, plates: [], herd: { at: [33, -10], home: [-8, -13], count: 4, follows: true } },
      { x: 117, y: -6, r: 2.5, plates: [], herd: { at: [103, -32.4], home: [88, -13.6], count: 3, follows: true } },
    ],
    crystals: [], vents: [[-78, -10], [144, -14]], predators: guards([12, -11.5], [19, -10.5]), crabs: [{ x: -64, y: -13, size: 0.5 }, { x: 134, y: -13, size: 0.66 }],
    pearls: [[-66, 10.4], [16, -27], [153, -5]], exit: [144, -4], gifts: [{ id: 'lantern', at: [-64, -3] }, { id: 'lure', at: [-46, 3] }],
    homes: [[-74, 0], [-78, 2.6], [-70, 3.4], [-76, -4], [-69, -2.4], [-81, -1]],
  },
  {
    // Everything so far: light through gaps in a root that only the leaper gets over, then a shaft that has to be stopped before either half of a picture can be read.
    ...COMMON, id: 't-roots-and-light', number: 19, name: 'Roots and Light', begin: 3, few: 1,
    brief: 'The light has to shine through the root, and only the leaper gets behind it. After that a great seed, a woken spring and a broken picture wait. You know all of it by now!', tip: 'Light goes through gaps that you do not fit through!',
    world: { left: -100, right: 136, bottom: -46, top: 9 }, weather: 'night', start: [-88, 0],
    ground: [[-100, -7], [-84, -13], [-70, -15], [-54, -13], [-40, -12], [-28, -15], [-18, -12], [-13, 21], [-3, 21], [2, -12], [14, -14], [30, -14], [48, -12], [62, -15], [75, -12], [80, 21], [90, 21], [95, -13], [112, -15], [136, -6]],
    masses: [[-78, -3.4, 4, 1.6], [16, 1.6, 4.8, 1.8]],
    roots: [tall(-40, -15), tall(48, -15)],
    caves: [
      { path: [[-54, -12], [-50.4, -21]], r: 2.2 }, { path: [[-31, -13], [-35, -21], [-42, -21.4]], r: 2.2 }, { path: [[-50.4, -21], [-42, -21.4]], r: 0.6 }, { path: [[-45, -4.4], [-35.5, -4.4]], r: 0.6 },
      { path: [[-70, -14], [-71, -25], [-62, -32], [-24, -34], [-5, -29], [3, -20], [7, -13]], r: 2.3 },
      { path: [[24, -13], [24, -32]], r: 3 }, { path: [[24, -25], [14, -26]], r: 2.4 }, { path: [[13, -26.4], [12, -26.4]], r: 3.2 },
      { path: [[60, -14], [64, -22], [57, -26]], r: 2 },
      { path: [[37, -13], [36, -25], [44, -33], [66, -35], [86, -31], [94, -22], [99, -13]], r: 2.3 },
    ],
    walls: [{ x: -40, need: 1, spring: true, high: true }, { x: 48, need: 1, spring: true }],
    springs: [{ x: -44.8, y: -12, half: 1.6 }, { x: -35.2, y: -12.6, half: 1.6 }, { x: 24, y: -34, half: 2.8 }, { x: 43.2, y: -12.6, half: 1.6 }, { x: 52.8, y: -13, half: 1.6 }],
    breaths: [{ springs: [0], plates: [[-20, -4]] }],
    stoppers: [{ seed: { at: [14.6, -11.6], nest: [24, -32] }, shuts: [2], wakes: [3] }],
    gates: [
      { x: -50, y: -32.6, r: 2.7, plates: [], buds: [[-41, -21.4], [-36, -4.4], [-62, 8.8]] },
      { x: 62, y: -34.6, r: 2.7, plates: [], wall: { at: [12, -26], also: [64, 1], shells: [[5, 2], [33, 3], [57.6, -25.4], [72, -6]] } },
    ],
    crystals: [], vents: [[-92, -9], [114, -14]], predators: hunters([14, -5], [112, -9]), crabs: [{ x: -76, y: -13, size: 0.5 }, { x: 104, y: -13, size: 0.66 }],
    pearls: [[-26, 2.6], [70, 10.4], [129, -5]], exit: [114, -4], gifts: [{ id: 'leap', at: [-80, 4] }, { id: 'lantern', at: [-70, -6] }],
    homes: [[-88, 0], [-92, 2.6], [-85, 3.4], [-90, -4], [-84, -4], [-95, -1]],
  },
  {
    // A giant that lost its light and follows any lantern. Buds on its back, a spring under it, and the great seed to give it back.
    ...COMMON, id: 't-the-lost-light', number: 20, name: 'The Lost Light', size: 'medium', begin: 3, few: 1,
    brief: 'The Duskmane lost its light and swims after every lantern. Wake the buds on its back, throw it up with a spring to free it of its old roots, and give it back the great seed.', tip: 'It is not evil, only lost. Lead it with the lantern!',
    world: { left: -98, right: 96, bottom: -44, top: 9 }, weather: 'night', start: [-86, 0],
    ground: [[-98, -7], [-82, -13], [-66, -16], [-52, -12], [-46, 21], [-36, 21], [-30, -14], [-14, -20], [8, -23], [30, -20], [44, -14], [49, 21], [59, 21], [64, -13], [78, -17], [96, -7]],
    masses: [[-64, 1.2, 4.4, 1.7]],
    roots: [{ path: [[-74, -18], [-73, -10], [-69, -6.4]], r: 1.2, tip: 0.6 }],
    caves: [
      { path: [[-54, -7], [-27, -8]], r: 2.2 }, { path: [[41, -8], [67, -7]], r: 2.2 }, { path: [[-64, -14], [-69, -24], [-63, -29]], r: 2.5 }, { path: [[-63, -29.4], [-58, -29.4]], r: 3.2 },
      { path: [[-21, -17], [-23, -27], [-13, -32]], r: 2.1 }, { path: [[33, -17], [37, -27], [27, -32]], r: 2.1 },
    ],
    springs: [{ x: -4, y: -22, half: 2 }, { x: 20, y: -22, half: 2 }], breaths: [{ springs: [0], plates: [[27, -32]] }, { springs: [1], plates: [[-13, -32]] }],
    gates: [{ x: -41, y: -7.5, r: 2.5, plates: [], buds: [[-60, -29.6], [-56, -8], [-78, 8.8]] }, { x: 54, y: -7.5, r: 2.5, plates: [], boss: true }],
    crystals: [], vents: [[-90, -9], [80, -15]], predators: hunters([-80, -9], [70, -9]), crabs: [{ x: -78, y: -12, size: 0.5 }, { x: 70, y: -14, size: 0.66 }],
    pearls: [[-55, 10.4], [30, -31], [89, -5]], giant: { nest: [8, -10], left: -24, right: 38 }, boss: { name: 'Duskmane', seed: [8, -20.6], back: [-33, -7.7] }, exit: [78, -3],
    gifts: [{ id: 'lantern', at: [-76, 3] }],
    homes: [[-86, 0], [-90, 2.6], [-82, 3.4], [-88, -4], [-81, -3], [-94, -1]],
  },
];
