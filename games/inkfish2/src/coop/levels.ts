/** The levels for two to six friends who help each other. Plain data. They open one after another, on a map of their own. */
import type { PartyMap } from '../party/maps';
import type { BiomeName } from '../engine/biomes';
import { HUNTER_SIZE } from '../party/rules';
import type { Gate, Point } from '../levels/types';
import type { BreathDef } from './breath';
import { DROWNED_FOREST } from './chapter2';
import type { HerdDef } from './herd';
import type { HeartDef } from './huddle';
import { HUNTS } from './hunts';
import type { QuarryDef } from './quarry';
import type { SeedDef, StopperDef } from './seed';
import type { WallDef } from './wall';
import type { Gift } from './skills';

/** A stone door. It opens for its plates, or for one of the puzzles instead: then it has no plates. */
export interface CoopGate extends Gate {
  /** Open only while somebody is at one of its plates. */
  readonly hold?: true;
  /** Light that has to spring from the first lamp over the friends to the second. */
  readonly light?: { readonly from: Point; readonly to: Point; /** Where two friends can stand, one of them with Mirror scales. Shown to a team that gets nowhere. */ readonly stand?: readonly [Point, Point] };
  /** A painted wall and the shells that sing its colours. */
  readonly wall?: WallDef;
  /** Shy little ones that have to be driven home. */
  readonly herd?: HerdDef;
  /** A seed too heavy for one, and the nest it belongs in. */
  readonly seed?: SeedDef;
  /** Buds that open in lantern light and have to be woken by another friend. At most four. */
  readonly buds?: readonly Point[];
  /** Where the pearl lies that opens it. */
  readonly key?: Point;
  /** It opens once the boss is free. */
  readonly boss?: true;
}
/** The Moonback's pieces of crust need light from these lamps. The Duskmane follows a lantern, and wants the great seed that lies at `seed`. */
export type BossDef = { readonly name: 'Moonback'; readonly lamps: readonly Point[]; readonly back: Point } | { readonly name: 'Duskmane'; readonly seed: Point; readonly back: Point };
export interface CoopLevel extends PartyMap {
  readonly gates?: readonly CoopGate[];
  /** Bubble springs that wait for a friend at their plate. */
  readonly breaths?: readonly BreathDef[];
  /** Great seeds that stop a spring for good once they lie in their nest, so that others blow. */
  readonly stoppers?: readonly StopperDef[];
  /** The first so many hunters guard a den: they are always there. */
  readonly guards?: number;
  /** The size everybody starts with. */
  readonly begin: 1 | 2 | 3 | 4;
  /** The shell the shining pearls have to be carried into. Without it, taking them is enough. */
  readonly shell?: Point;
  /** Shining pearls the way out waits for. */
  readonly keys?: readonly Point[];
  /** Bubbles that make whoever touches them tiny for a while. */
  readonly shrinkers?: readonly Point[];
  /** The skills that float here. Each unlocks something in this level. */
  readonly gifts: readonly Gift[];
  /** Guards the shining pearls, and never leaves the water between `left` and `right`. */
  readonly giant?: { readonly nest: Point; readonly left: number; readonly right: number; /** On a hunt, as with the predators. */ readonly health?: number; /** Its hide is too hard to bite, except while it sees stars after running into a crystal. */ readonly tough?: true };
  /** The giant is the boss. `back`: where everybody goes when all were caught. */
  readonly boss?: BossDef;
  /** Warm water round an ember, in a cold sea. */
  readonly heart?: HeartDef;
  /** One of the hunts, which have no order. See hunts.ts. */
  readonly hunt?: true;
  /** What the team hunts for here. Without it a hunt is about its predators. */
  readonly quarry?: QuarryDef;
  /** The light everybody swims into at the end. */
  readonly exit: Point;
  /** So many of the other hunters are there for two or three players. The rest come with the fourth. */
  readonly few: number;
}

const COMMON = {
  size: 'small', goal: { kind: 'grow' }, surface: 6.5, sky: 16, currents: [], biome: 'reef',
} as const satisfies Partial<CoopLevel>;
const hunters = (...at: readonly Point[]): CoopLevel['predators'] => at.map(([x, y]) => ({ x, y, size: HUNTER_SIZE }));
/** So big that even a full-grown fish is a meal, or nobody would have to lead them away. */
const GUARD_SIZE = 1.5;
const guards = (...at: readonly Point[]): CoopLevel['predators'] => at.map(([x, y]) => ({ x, y, size: GUARD_SIZE }));

/**
 * Cliffs split each level into bays. They rise higher than anybody can leap, so the only ways on are the ones that need two.
 * A plate glows while a fish is at it, and all plates of a door must glow at once.
 */
export const COOP_LEVELS: readonly CoopLevel[] = [
  {
    // A door for two, then a den: one friend smells sweet and leads the hunters away, the other fetches the pearl.
    ...COMMON, id: 't-two-plates', number: 1, name: 'Two Plates', begin: 1, full: 5, few: 0, guards: 2,
    brief: 'Two plates open the first door. The pearl for the second one lies in a den of hunters: one of you leads them away.', tip: 'One of you at each plate!',
    world: { left: -74, right: 80, bottom: -38, top: 9 }, weather: 'morning', start: [-62, 1],
    ground: [[-74, -6], [-60, -11], [-44, -15], [-30, -12], [-25, -11], [-20, 21], [-10, 21], [-5, -13], [10, -16], [27, -13], [32, 21], [42, 21], [47, -12], [62, -15], [80, -6]],
    masses: [[-47, 0.6, 5.4, 2], [-37, -6.6, 3.8, 1.5], [20, 1.6, 4.6, 1.8], [62, 1, 4.6, 1.8]],
    caves: [{ path: [[-28, -7], [-2, -7]], r: 1.9 }, { path: [[-48, -14], [-53, -23], [-41, -27]], r: 1.9 }, { path: [[1, -13], [6, -25]], r: 3.6 }, { path: [[8, -28], [20, -28]], r: 4.3 }, { path: [[24, -7], [50, -7]], r: 1.9 }],
    gates: [{ x: -15, y: -7, r: 2.2, plates: [[-64, -5.5], [-29, 2]] }, { x: 37, y: -7, r: 2.2, plates: [], key: [22, -29] }],
    crystals: [], vents: [[-55, -13], [54, -14]], predators: guards([9.5, -26.6], [12.5, -29]),
    crabs: [{ x: -40, y: -12, size: 0.4 }, { x: 68, y: -10, size: 0.66 }],
    pearls: [[-41, -27], [14, -30.6], [54, 10.2]], exit: [70, -2],
    gifts: [{ id: 'lure', at: [6, -4] }],
    homes: [[-62, 1], [-66, 3], [-58, 3.4], [-60, -3], [-55, -1.5], [-66, -1.5]],
  },
  {
    ...COMMON, id: 't-small-and-big', number: 2, name: 'Small and Big', begin: 4, full: 5, few: 2,
    brief: 'A tiny bubble makes one of you small enough for the cracks. Stone breaker lets another break the crystals.', tip: 'Who goes tiny? Touch the pink bubble!',
    world: { left: -80, right: 80, bottom: -38, top: 9 }, weather: 'sunset', start: [-68, 1],
    ground: [[-80, -7], [-66, -13], [-50, -15], [-36, -13], [-31, -12], [-26, 21], [-15, 21], [-10, -13], [4, -17], [20, -14], [25, -13], [30, 21], [40, 21], [45, -13], [60, -16], [80, -7]],
    masses: [[-54, 0.4, 5.6, 2.1], [-43, -5.4, 3.8, 1.5], [6, 1.2, 5, 1.9], [13, -7.6, 3.6, 1.4], [62, 1, 4.6, 1.8]],
    caves: [
      { path: [[-34, -8], [-7, -8]], r: 2.1 }, { path: [[-64, -12], [-66, -20], [-61, -28]], r: 2.1 }, { path: [[-42, -26], [-39, -26]], r: 3.2 },
      { path: [[2, -16], [-2, -23], [5, -31]], r: 2.1 }, { path: [[22, -9], [48, -9]], r: 2.1 },
    ],
    cracks: [{ path: [[-45, -13.5], [-42, -24]], r: 0.48 }, { path: [[24, 0], [46, 0.6]], r: 0.48 }],
    // Behind the second door lies its own pearl: only a tiny friend gets there and back.
    gates: [{ x: -20.5, y: -8, r: 2.4, plates: [[-38.5, -26], [-61.4, -27.6]] }, { x: 35, y: -9, r: 2.4, plates: [], key: [54, 3.4] }],
    crystals: [{ x: -66, y: -20, r: 2.3, need: 5, ram: true }, { x: -2, y: -23, r: 2.3, need: 5, ram: true }],
    shrinkers: [[-49, -7.5], [-42.6, -27.2], [17, 0.6], [50, -4]], vents: [[-74, -10], [66, -15]], predators: hunters([4, -11], [58, -8], [-3, 0]),
    crabs: [{ x: 16, y: -12, size: 0.88 }], pearls: [[-40.4, -24.6], [4.8, -30.6], [72, -6]], exit: [67, -4],
    gifts: [{ id: 'ram', at: [-57, -5] }],
    homes: [[-68, 1], [-72, 3], [-64, 3.4], [-66, -4], [-72, -2], [-62, -1]],
  },
  {
    ...COMMON, id: 't-the-bait', number: 3, name: 'The Bait', begin: 3, full: 5, few: 1,
    brief: 'The giant guards three shining pearls. Whoever smells sweet leads it away, the others take them.', tip: 'It only follows what it can see. Hide in the caves below!',
    world: { left: -86, right: 86, bottom: -40, top: 9 }, weather: 'storm', start: [-74, 0],
    ground: [[-86, -7], [-72, -12], [-60, -13], [-55, -12], [-50, 21], [-41, 21], [-36, -15], [-20, -20], [4, -23], [28, -20], [42, -15], [47, 21], [56, 21], [61, -12], [72, -14], [86, -7]],
    masses: [[-68, 1.4, 4.2, 1.7]],
    caves: [
      { path: [[-58, -7], [-33, -8]], r: 1.8 }, { path: [[39, -8], [64, -7]], r: 1.8 },
      { path: [[-28, -16], [-27, -26], [-14, -29]], r: 1.8 }, { path: [[33, -16], [33, -26], [21, -30]], r: 1.8 }, { path: [[-14, -29], [4, -33], [21, -30]], r: 1.8 },
    ],
    crystals: [], vents: [[-80, -9], [72, -13]], predators: hunters([72, -6], [-64, -8]),
    crabs: [{ x: -76, y: -9, size: 0.66 }], pearls: [[7.4, -32.6], [-30, 10.4], [80, -4]],
    keys: [[-3, -19.6], [4, -20.6], [11, -19.8]], gifts: [{ id: 'lure', at: [-63, -8] }], giant: { nest: [4, -14], left: -31, right: 38 }, exit: [72, 0],
    homes: [[-74, 0], [-78, 2.6], [-72, 3.6], [-76, -4], [-70, -5], [-64, -3]],
  },
  {
    ...COMMON, id: 't-pass-the-light', number: 4, name: 'Pass the Light', paid: true, begin: 2, full: 5, few: 1,
    brief: 'Light springs from the lamp to a fish, and on to the next. Find the places from where it goes round the rocks to the far lamp.', tip: 'Swim near the glowing lamp and look where the light goes!',
    world: { left: -92, right: 92, bottom: -38, top: 9 }, weather: 'night', start: [-82, 1],
    ground: [[-92, -6], [-76, -12], [-60, -15], [-49, -13], [-44, -12], [-39, 21], [-29, 21], [-24, -13], [-12, -17], [4, -18], [14, -13], [19, 21], [29, 21], [34, -13], [50, -17], [70, -14], [92, -6]],
    masses: [[-64, -2.6, 2.4, 6.4], [-52, 2.6, 3.4, 1.6], [2, -7, 2.4, 6], [50, -5, 4.8, 1.8], [64, 1.4, 4, 1.6]],
    caves: [{ path: [[-47, -7], [-21, -7]], r: 1.9 }, { path: [[11, -7], [37, -7]], r: 1.9 }, { path: [[-68, -13], [-73, -23], [-60, -28]], r: 1.9 }, { path: [[-14, -15], [-19, -24], [-6, -28]], r: 2 }, { path: [[56, -16], [52, -25], [66, -29]], r: 1.9 }],
    gates: [{ x: -34, y: -7, r: 2.2, plates: [], light: { from: [-79, -6], to: [-49, -8.4] } }, { x: 24, y: -7, r: 2.2, plates: [], light: { from: [-7, -27.8], to: [13, 1] } }],
    crystals: [], vents: [[-55, -14], [58, -16]], predators: hunters([56, -11], [72, -6], [-70, -9]),
    crabs: [{ x: -52, y: -11, size: 0.5 }, { x: 8, y: -14, size: 0.66 }, { x: 76, y: -10, size: 0.88 }],
    pearls: [[-60, -28], [44, 10.2], [66, -29]], exit: [78, -1],
    gifts: [{ id: 'mirror', at: [-17, 1] }],
    homes: [[-82, 1], [-86, 2.6], [-78, 3.4], [-84, -3], [-77, -1.5], [-73, 2]],
  },
  {
    ...COMMON, id: 't-the-shy-ones', number: 5, name: 'The Shy Ones', paid: true, begin: 1, full: 5, few: 0, guards: 2,
    brief: 'These little ones swim away from you. Drive them to their glowing coral, from two sides. They will not swim past hunters: lead those away first, out through the open door.', tip: 'Get behind them, then swim slowly towards the coral!',
    world: { left: -84, right: 104, bottom: -34, top: 9 }, weather: 'sunset', start: [-74, 0],
    ground: [[-84, -7], [-70, -13], [-54, -16], [-39, -13], [-34, -12], [-29, 21], [-19, 21], [-14, -13], [0, -17], [14, -16], [30, -17], [44, -13], [49, 21], [59, 21], [64, -13], [82, -17], [94, -13], [104, -6]],
    masses: [[-50, 2.6, 4, 1.6], [14, -4.4, 5.4, 2.1], [78, -3, 5, 1.9]],
    caves: [{ path: [[-37, -8], [-11, -8]], r: 2 }, { path: [[41, -7], [67, -7]], r: 2 }, { path: [[-54, -14], [-59, -23], [-46, -27]], r: 1.9 }, { path: [[10, -14.5], [4, -23], [16, -27]], r: 1.9 }],
    gates: [{ x: -24, y: -8, r: 2.3, plates: [], herd: { at: [-56, -5], home: [-41, -11.7], count: 3 } }, { x: 54, y: -7, r: 2.3, plates: [], herd: { at: [33, -10], home: [-8, -12.9], count: 4 } }],
    crystals: [], vents: [[-64, -13], [84, -15]], predators: guards([12, -11.5], [19, -10.5]),
    crabs: [{ x: -66, y: -12, size: 0.5 }, { x: 88, y: -12, size: 0.66 }],
    pearls: [[-46, -27], [16, -27], [70, 10.2]], exit: [90, -2],
    gifts: [{ id: 'lure', at: [-4, 1] }],
    homes: [[-74, 0], [-78, 2.6], [-70, 3.4], [-76, -4], [-69, -2], [-72, -6.5]],
  },
  {
    ...COMMON, id: 't-the-painted-wall', number: 6, name: 'The Painted Wall', paid: true, begin: 3, full: 5, few: 2,
    brief: 'A painted wall shows an order of colours. While one of you looks at it, the next shell glows for the others.', tip: 'One looks at the picture, the other touches the glowing shell!',
    world: { left: -84, right: 132, bottom: -38, top: 9 }, weather: 'morning', start: [-72, 0],
    ground: [[-84, -7], [-70, -13], [-54, -16], [-37, -13], [-32, -12], [-27, 21], [-17, 21], [-12, -13], [2, -17], [20, -17], [34, -13], [39, 21], [49, 21], [54, -13], [68, -17], [80, -13], [85, 21], [95, 21], [100, -13], [114, -16], [132, -7]],
    masses: [[-52, 0.6, 4.4, 1.9], [12, 0, 5.4, 2], [68, 0.4, 4.8, 1.8]],
    caves: [
      { path: [[-35, -7], [-9, -7]], r: 2.1 }, { path: [[31, -8], [57, -8]], r: 2.1 }, { path: [[77, -7], [103, -7]], r: 2.1 },
      { path: [[-8, -27], [-5, -27]], r: 3.2 }, { path: [[24, -15], [30, -23], [22, -31]], r: 2.1 }, { path: [[-60, -14], [-64, -23], [-50, -28]], r: 2.1 },
    ],
    cracks: [{ path: [[-2, -14.5], [-5.4, -25]], r: 0.48 }],
    gates: [{ x: -22, y: -7, r: 2.4, plates: [], wall: { at: [-51, -28], shells: [[-59, 3], [-45, -8], [-40, 2]] } }, { x: 44, y: -8, r: 2.4, plates: [], wall: { at: [-8, -26.6], shells: [[-7, 2], [3, -9], [22, 3], [28, -8]] } }],
    crystals: [{ x: -63.4, y: -21, r: 2.4, need: 5, ram: true }, { x: 29, y: -22, r: 2.3, need: 5, ram: true }, { x: 90, y: -7, r: 2.4, need: 5, pair: true }],
    shrinkers: [[10, -12], [-4.4, -28.2]], vents: [[-74, -10], [116, -15]], predators: hunters([14, -7], [66, -11], [-50, -4]),
    crabs: [{ x: -46, y: -13, size: 0.66 }, { x: 62, y: -13, size: 0.88 }], pearls: [[-67, 10.2], [22, -31], [74, 10.6]], exit: [116, -2],
    gifts: [{ id: 'ram', at: [-66, -8] }],
    homes: [[-72, 0], [-76, 2.6], [-68, 3.4], [-74, -4], [-67, -2], [-79, -1]],
  },
  {
    ...COMMON, id: 't-bring-them-home', number: 7, name: 'Bring Them Home', paid: true, begin: 1, full: 5, few: 0, guards: 2,
    brief: 'Three shining pearls lie in three hiding places, and each needs another trick. Carry them into the big shell in the middle.', tip: 'Whoever is caught drops the pearl. A friend can pick it up!',
    world: { left: -76, right: 76, bottom: -46, top: 9 }, weather: 'storm', start: [-8, 1],
    ground: [[-76, -6], [-60, -14], [-40, -18], [-12, -16], [0, -19], [14, -16], [36, -18], [58, -14], [76, -6]],
    masses: [[-30, -2, 5.4, 2.1], [36, -4, 2.6, 6], [54, 1.6, 4, 1.6]],
    caves: [
      { path: [[-58, -12], [-52, -25]], r: 3.6 }, { path: [[-49, -30], [-35, -30]], r: 4.3 }, { path: [[46, -28], [49, -28]], r: 3.2 },
      { path: [[17, -16], [21, -28], [14, -39], [-8, -39]], r: 2.1 }, { path: [[61, -11], [68, -20], [63, -27]], r: 1.8 },
    ],
    cracks: [{ path: [[42, -15.6], [45.4, -26]], r: 0.48 }],
    gates: [{ x: 4, y: -39, r: 2.4, plates: [], light: { from: [60, -6], to: [19.6, -23] } }],
    crystals: [], shrinkers: [[29, -11], [45, -29.2]], vents: [[-30, -17], [30, -17]], predators: guards([-46, -29.4], [-39, -30.4]),
    crabs: [{ x: -26, y: -14, size: 0.5 }, { x: 52, y: -13, size: 0.66 }], pearls: [[14, 10.2], [-44, -32.8], [63, -27]],
    keys: [[-33, -31], [49.6, -28], [-8, -39]], shell: [0, -11.4], exit: [14, 1.4],
    gifts: [{ id: 'lure', at: [-20, -8] }, { id: 'mirror', at: [27, 3] }],
    homes: [[-8, 1], [-13, 3], [-3, 3], [-11, -3], [-4, -3.4], [2, -0.4]],
  },
  {
    // Two lanes, one over the other. What opens a door lies in the other lane.
    ...COMMON, id: 't-two-ways', number: 8, name: 'Two Ways', paid: true, begin: 2, full: 5, few: 1,
    brief: 'One of you swims above, one below. What opens your door is always in the other way, so you go in turns.', tip: 'Split up! Stone breaker goes below.',
    world: { left: -100, right: 100, bottom: -42, top: 9 }, weather: 'night', start: [-84, 0],
    ground: [[-100, -6], [-90, -20], [-78, -25], [-64, -23], [-56, -9], [-30, -8.5], [-26, 21], [-14, 21], [-10, -8.5], [4, -9.5], [20, -8.5], [24, 21], [36, 21], [40, -8.5], [54, -9], [62, -23], [76, -25], [90, -20], [100, -6]],
    masses: [[-74, -9, 5.4, 2.1], [70, 1.4, 4.6, 1.8], [76, -13, 5, 2]],
    caves: [
      { path: [[-67, -20], [67, -20]], r: 2 }, { path: [[-33, -2], [-7, -2]], r: 2 }, { path: [[17, -2], [43, -2]], r: 2 }, { path: [[-14, -20], [-11, -20]], r: 3.2 }, { path: [[23, -20], [27, -20]], r: 3.2 },
      { path: [[-12, -21], [-5, -31], [4, -33]], r: 1.8 }, { path: [[82, -21], [87, -31], [76, -35]], r: 1.8 },
    ],
    gates: [
      { x: -36, y: -20, r: 2.4, plates: [], wall: { at: [-37, 0.6], shells: [[-68, -17], [-58, -20], [-46, -20]] } },
      { x: -20, y: -2, r: 2.4, plates: [], wall: { at: [-12.5, -20], shells: [[-54, 2], [-43, -4], [-34, 3]] } },
      { x: 8, y: -20, r: 2.4, hold: true, plates: [[6, 0], [15.4, -20]] }, { x: 30, y: -2, r: 2.4, hold: true, plates: [[25, -20], [37.4, -2]] },
      { x: 50, y: -20, r: 2.4, hold: true, plates: [[70, -6], [57.4, -20]] },
    ],
    crystals: [{ x: 38, y: -20, r: 2.3, need: 5, ram: true }], vents: [[-82, -23], [84, -22]], predators: hunters([84, -13], [-78, -14], [76, -8]),
    crabs: [{ x: -50, y: -7, size: 0.5 }, { x: 14, y: -7, size: 0.5 }, { x: 68, y: -20, size: 0.66 }], pearls: [[4, -33], [2, 10.2], [76, -35]], exit: [88, -2],
    gifts: [{ id: 'ram', at: [-80, -11] }],
    homes: [[-84, 0], [-88, 2.6], [-80, 3.4], [-86, -5], [-79, -4], [-73, 1]],
  },
  {
    // The giant is a tool here: it breaks two crystals with pearls, and the lid of a shaft with a lamp in it. That light opens the door to the shell.
    ...COMMON, id: 't-the-great-crash', number: 9, name: 'The Great Crash', paid: true, begin: 3, full: 5, few: 1,
    brief: 'Only the giant can break these crystals. Two hide pearls, and one is the lid over a lamp. Let the light out, pass it on to open the door, and carry the pearls to the shell behind it.', tip: 'Smell sweet, wait behind a crystal, and dodge!',
    world: { left: -92, right: 98, bottom: -40, top: 9 }, weather: 'morning', start: [-80, 0],
    ground: [[-92, -7], [-78, -13], [-64, -14], [-59, -12], [-54, 21], [-44, 21], [-39, -15], [-24, -19], [4, -21], [32, -19], [48, -14], [53, 21], [63, 21], [68, -13], [82, -16], [98, -6]],
    masses: [[-66, 2.6, 4, 1.5]],
    caves: [
      { path: [[-62, -7], [-36, -8]], r: 1.9 }, { path: [[45, -7], [71, -7]], r: 2 }, { path: [[-29, -17], [-33, -26], [-23, -31]], r: 1.9 }, { path: [[38, -17], [41, -26], [30, -31]], r: 1.9 }, { path: [[-23, -31], [4, -34], [30, -31]], r: 1.8 }, { path: [[5, -20], [4.4, -34]], r: 1.9 },
      { path: [[-82, -11], [-86, -21], [-76, -27]], r: 1.8 },
    ],
    gates: [{ x: 58, y: -7, r: 2.4, plates: [], light: { from: [4.7, -26.6], to: [22, 2.4] } }],
    crystals: [{ x: -19, y: -9, r: 2.3, need: 99 }, { x: 5.2, y: -18.2, r: 3.3, need: 99 }, { x: 28, y: -8, r: 2.3, need: 99 }], vents: [[-70, -13], [86, -14]], predators: hunters([-64, -9], [88, -7]),
    crabs: [{ x: -74, y: -10, size: 0.66 }, { x: 91, y: -9, size: 0.66 }], pearls: [[-76, -27], [-10, -32.6], [92, -4]],
    keys: [[-19, -9], [28, -8]], shell: [75, -9], giant: { nest: [14, -12], left: -33, right: 42 }, exit: [82, -1],
    gifts: [{ id: 'lure', at: [-68, -8.6] }],
    homes: [[-80, 0], [-84, 2.6], [-77, 3.6], [-82, -4], [-75, -5], [-73, 0]],
  },
  {
    // Everything of the chapter once more, one bay after the other.
    ...COMMON, id: 't-the-great-light', number: 10, name: 'The Great Light', size: 'medium', paid: true, begin: 1, full: 5, few: 1,
    brief: 'The Moonback sleeps badly under a crust of dark crystal. Hide behind a crystal so it crashes, then push a piece of the crust off together. The signs show where to go. There are three pieces!', tip: 'Once it has crashed, it lies still. Take your time!',
    world: { left: -132, right: 96, bottom: -42, top: 9 }, weather: 'sunset', start: [-122, 0],
    ground: [
      [-132, -7], [-118, -13], [-104, -16], [-96, -12], [-91, 21], [-81, 21], [-76, -13], [-63, -17], [-50, -12], [-45, 21], [-35, 21], [-30, -14], [-14, -20], [8, -23], [30, -20], [44, -14],
      [49, 21], [59, 21], [64, -13], [78, -17], [96, -7],
    ],
    masses: [[-109, -3, 2.4, 6.4]],
    caves: [
      { path: [[-99, -7], [-73, -7]], r: 2 }, { path: [[-53, -7], [-27, -8]], r: 2 }, { path: [[41, -8], [67, -7]], r: 2 }, { path: [[-105, -14], [-110, -24], [-97, -29]], r: 2 },
      { path: [[-19, -17], [-21, -27], [-11, -32]], r: 1.9 }, { path: [[31, -17], [35, -27], [25, -32]], r: 1.9 },
    ],
    gates: [{ x: -86, y: -7, r: 2.4, plates: [], light: { from: [-97, -28.6], to: [-97, 2.6], stand: [[-110, -22], [-101, -6]] } }, { x: -40, y: -7.5, r: 2.4, plates: [], herd: { at: [-57, -4], home: [-71, -12.8], count: 3 } }, { x: 54, y: -7.5, r: 2.4, plates: [], boss: true }],
    // The boss breaks them, and they grow back.
    crystals: [{ x: -15, y: -10, r: 2.3, need: 99 }, { x: 8, y: -10.5, r: 2.3, need: 99 }, { x: 31, y: -10, r: 2.3, need: 99 }], vents: [[-122, -10], [76, -15]], predators: hunters([-118, -8], [70, -9]),
    crabs: [{ x: -114, y: -11, size: 0.5 }, { x: -58, y: -13, size: 0.66 }], pearls: [[25, -32], [-56, 10.4], [-11, -32]],
    giant: { nest: [19.5, -10], left: -24, right: 38 }, boss: { name: 'Moonback', lamps: [[-20, 3.4], [-9, 3.4], [2, 3.4], [13, 3.4], [24, 3.4], [35, 3.4]], back: [-33, -7.7] }, exit: [78, -3],
    gifts: [{ id: 'mirror', at: [-114, 3] }, { id: 'lure', at: [-68, -5] }],
    homes: [[-122, 0], [-126, 2.6], [-118, 4], [-124, -4], [-117, -2], [-128, -1.6]],
  },
  ...DROWNED_FOREST,
];
/** Levels in each chapter, and what the chapters are called. */
export const TEAM_CHAPTER = 10;
export interface TeamChapter { readonly name: string; readonly biome: BiomeName }
export const TEAM_CHAPTERS: readonly TeamChapter[] = [{ name: 'The Lagoon', biome: 'reef' }, { name: 'The Drowned Forest', biome: 'forest' }];
export const teamChapterOf = (level: number): number => Math.ceil(level / TEAM_CHAPTER);
/** A level with puzzles or a hunt. */
export const coopOf = (id: string): CoopLevel | undefined => [...HUNTS, ...COOP_LEVELS].find((l) => l.id === id);
export const titleOf = (level: Pick<CoopLevel, 'hunt' | 'number'>): string => `${level.hunt ? 'Hunt' : 'Level'} ${level.number}`;
/** Whether somebody in the room has to have the full game for it. */
export const needsFull = (level: CoopLevel, full: boolean): boolean => level.paid === true && !full;
/** Levels open one after another. `done` is the highest one that anybody in the room has finished, `full` whether anybody there has the full game. */
export const coopOpen = (level: CoopLevel, done: number, full: boolean): boolean => level.number <= done + 1 && !needsFull(level, full);
