import type { LevelDef, Point } from '../levels/types';

export type MapSize = 'small' | 'medium' | 'large';
/** A sea to play in with friends: a level without a goal, and places to come back to after a bite. */
export interface PartyMap extends LevelDef {
  readonly size: MapSize;
  /** Opens when anybody in the room has the full game. */
  readonly paid?: true;
  /** At least one for each player, and some near the middle: that is where the cold leaves water. */
  readonly homes: readonly Point[];
}
export const SIZES: readonly { readonly id: MapSize; readonly name: string; readonly fits: string }[] = [
  { id: 'small', name: 'Small', fits: 'quick to find each other' }, { id: 'medium', name: 'Medium', fits: 'best for 3 or more' }, { id: 'large', name: 'Large', fits: 'best for 4 or more' },
];

/** Width to height of a map's picture. Bigger seas are wider, not taller. */
export const ASPECT: Readonly<Record<MapSize, number>> = { small: 2, medium: 2.5, large: 3 };

/** What every map has in common. Only rock, plants and vents: currents, ice and springs do not work with friends. */
const COMMON = {
  goal: { kind: 'grow' }, full: 5, brief: 'Eat, grow, and mind your bigger friends.', tip: 'The crack is too narrow for big fish.',
  surface: 6.5, sky: 16, crystals: [], currents: [], pearls: [],
} as const satisfies Partial<LevelDef>;
const hunters = (...at: readonly Point[]): LevelDef['predators'] => at.map(([x, y]) => ({ x, y, size: 0.95 }));

/** The first crack of each map is its hiding place. */
export const MAPS: readonly PartyMap[] = [
  {
    ...COMMON, id: 'p-coral-bowl', number: 1, name: 'Coral Bowl', size: 'small',
    world: { left: -30, right: 30, bottom: -20, top: 9 }, weather: 'morning', start: [-20, 1],
    ground: [[-30, -3], [-21, -8], [-8, -11], [8, -11.5], [21, -8.5], [30, -2.5]],
    masses: [[0, -1.6, 6, 2.6], [-15.5, -1.6, 2.6, 1.4], [16, 0.4, 3, 1.5]],
    caves: [{ path: [[-13, -10], [-9, -15.8], [7, -16], [13, -10]], r: 1.95 }],
    cracks: [{ path: [[-8, -1.4], [8, -1.8]], r: 0.62 }],
    vents: [[0, -16]], predators: hunters([9, -7.5], [-9, -7]),
    homes: [[-24, 1], [24, 2.5], [-8, 4], [9, 4], [-22, -4], [23, -4]],
  },
  {
    // One long, crooked island: you chase each other round it.
    ...COMMON, id: 'p-ring-reef', number: 2, name: 'Ring Reef', size: 'small',
    world: { left: -32, right: 32, bottom: -22, top: 9 }, weather: 'night', start: [-26, 1],
    ground: [[-32, -4], [-22, -10], [-8, -15.5], [8, -14], [20, -15], [32, -3]],
    masses: [[-6, -2.4, 7, 3], [4, -5, 7, 3.2], [11, -6.8, 5, 2.4]],
    caves: [], cracks: [{ path: [[-1, 2], [2, -10]], r: 0.62 }],
    vents: [[-10, -14], [17, -14]], predators: hunters([-18, -5], [21, -6]),
    homes: [[-26, 1], [26, 1], [-7, 4], [7, 2], [-8, -10.5], [7, -11.2]],
  },
  {
    // Two broken walls, one low and one leaning, with a gate through each: many corners to turn behind.
    ...COMMON, id: 'p-sunken-gates', number: 3, name: 'Sunken Gates', size: 'small',
    world: { left: -33, right: 33, bottom: -21, top: 9 }, weather: 'storm', start: [-26, 1],
    ground: [[-33, -3], [-24, -8], [-10, -13], [4, -12], [18, -15], [33, -3]],
    masses: [[-16, -10, 6, 4.4], [-13.5, -4.2, 5.6, 3.6], [-8, -1.6, 5, 1.7], [6, 1.4, 4.4, 1.7]],
    roots: [{ path: [[24, -15], [19, -8], [12, -3]], r: 4.6, tip: 1 }],
    caves: [{ path: [[-23, -6.6], [-14, -7.8], [-6, -7.4]], r: 2.1 }, { path: [[9, -8.6], [18, -9.4], [28, -7]], r: 2.1 }],
    cracks: [{ path: [[0, 1.1], [12, 1.7]], r: 0.62 }],
    vents: [[-1, -12.6], [23, -11]], predators: hunters([2, -5], [28, -1]),
    homes: [[-27, 1], [27, 2.4], [-8, 3.4], [6, 5.4], [-1, -9.6], [6, -4.5]],
  },
  {
    // A great root hangs from each bank, neither like the other, and a tunnel winds below them.
    ...COMMON, id: 'p-root-hall', number: 4, name: 'Root Hall', size: 'medium', paid: true, biome: 'forest',
    world: { left: -48, right: 48, bottom: -29, top: 9 }, weather: 'fireflies', start: [-41, 3],
    ground: [[-48, -5], [-38, -8], [-26, -12.4], [-10, -13.6], [6, -16], [18, -15], [34, -11], [48, -3]],
    masses: [[-3, -4.4, 6, 2.2], [3, -3, 5, 1.8]],
    roots: [
      { path: [[-49, -2], [-38, -1.6], [-29, -4.6], [-20, -4], [-13, -8.4]], r: 1.9, tip: 0.6 }, { path: [[-32, -3.8], [-26, -0.4], [-18, 0.6]], r: 1.1, tip: 0.5 },
      { path: [[49, -0.4], [38, 0.2], [28, -1.8], [20, -5.6]], r: 2, tip: 0.8 }, { path: [[33, -1], [30, -5.6], [25, -8]], r: 1.2, tip: 0.5 },
    ],
    caves: [{ path: [[-30, -12], [-25, -21], [-10, -23.5], [5, -21.5], [17, -24.5], [30, -20], [35, -11]], r: 2.2 }],
    cracks: [{ path: [[-10, -4.6], [9, -2.8]], r: 0.62 }],
    vents: [[-12, -25], [18, -26], [-40, -8]], predators: hunters([-20, -10], [13, -9], [38, -5]),
    homes: [[-41, 3], [41, 4], [-28, 3.6], [24, 3.4], [-7, 3], [7, 3], [-5, -9.5], [41, -5]],
  },
  {
    // A long shelf steps down into a trench far to one side. The end of a round is a fight up and down.
    ...COMMON, id: 'p-deep-trench', number: 5, name: 'Deep Trench', size: 'medium', paid: true,
    world: { left: -48, right: 48, bottom: -30, top: 9 }, start: [-42, 1],
    ground: [[-48, -4], [-34, -7], [-22, -6.6], [-14, -13], [-2, -14], [6, -24], [20, -25], [27, -11], [37, -9], [48, -3]],
    masses: [[-31, 0.4, 6, 1.9], [-9, -3.4, 5, 2], [-3, -5, 4, 1.8], [12, -1, 4.4, 1.7], [15, -13, 4, 1.8], [34, -1.4, 5, 2]],
    caves: [{ path: [[8, -21], [-6, -21.5], [-20, -18], [-28, -7]], r: 2.2 }, { path: [[20, -20], [31, -19], [38, -9]], r: 2.2 }],
    cracks: [{ path: [[-15, -3], [3, -5.4]], r: 0.62 }],
    vents: [[9, -24], [17, -24], [40, -7]], predators: hunters([-22, -3], [25, -6], [12, -18]),
    homes: [[-42, 1], [42, 2], [-20, 4], [21, 3.6], [-6, 2], [4, 2], [-40, -2.4], [6, -9]],
  },
  {
    // A long ridge stands out of the water on one side, the seabed steps down on the other, and winding caves join them.
    ...COMMON, id: 'p-grand-reef', number: 6, name: 'Grand Reef', size: 'large', paid: true,
    world: { left: -70, right: 70, bottom: -36, top: 9 }, weather: 'morning', start: [-63, 1],
    ground: [[-70, -4], [-58, -7], [-44, -9], [-26, -9.6], [-17, -13.6], [0, -14.4], [12, -19], [34, -20], [45, -12], [58, -9.6], [70, -3]],
    masses: [[-43, 1.4, 9, 4.6], [-32, 3.6, 10, 6], [-45, -1.8, 8, 3.4], [-32, -2, 8, 3], [-3, -5, 6, 2.2], [4, -3.6, 5, 1.8], [22, -4.6, 6, 2], [30, -6.6, 5, 2], [44, 0.6, 5, 1.7], [52, -1, 4, 1.6], [18, -12.6, 5, 1.9]],
    caves: [
      { path: [[-55, -0.6], [-42, 1.4], [-31, 1.2], [-19, 1.8]], r: 2.2 },
      { path: [[-54, -8], [-50, -18], [-36, -22], [-22, -27.5], [-6, -25], [6, -28]], r: 2.2 }, { path: [[6, -28], [22, -26], [34, -28], [48, -24], [56, -9]], r: 2.2 },
      { path: [[-13, -13], [-20, -20], [-17, -26.6]], r: 2.2 }, { path: [[18, -27], [27, -28]], r: 3.6 },
    ],
    cracks: [{ path: [[-10, -5.4], [10, -3.2]], r: 0.62 }],
    vents: [[20, -31], [26, -32], [-36, -9], [32, -19.4]], predators: hunters([-59, -3], [-15, -5.4], [15, -8], [60, -3], [22, -26.5]),
    homes: [[-63, 1], [63, 1], [-52, 4.4], [36, 3.4], [-7, 2], [6, 2], [-6, -10.6], [14, 3.6], [-24, -6.4], [33, -14]],
  },
  {
    // Broad icy cliffs, each its own height, over a deep hall far to one side.
    ...COMMON, id: 'p-frozen-fjord', number: 7, name: 'Frozen Fjord', size: 'large', paid: true, biome: 'ice',
    world: { left: -68, right: 68, bottom: -38, top: 9 }, weather: 'aurora', start: [-61, 1],
    ground: [[-68, -3], [-56, -6], [-46, -12], [-39, -3.4], [-26, -2.4], [-20, -13], [-10, -17], [6, -15.6], [13, -9.4], [24, -9], [30, -15], [40, -18], [54, -9], [68, -4]],
    masses: [[-4, -3, 7, 2.4], [5, -4.6, 6, 2.4], [-48, -1, 5, 1.8], [30, -3, 6, 2], [37, -1.6, 5, 1.8], [54, 0.4, 4, 1.5]],
    caves: [
      { path: [[-48, -12], [-46, -21], [-32, -27], [-14, -25], [0, -29]], r: 2.2 }, { path: [[0, -29], [14, -26], [30, -29], [46, -24], [50, -11]], r: 2.2 },
      { path: [[-14, -15.5], [-18, -26]], r: 2.2 }, { path: [[26, -28.5], [36, -28]], r: 4 },
    ],
    cracks: [{ path: [[-13, -2.6], [13, -5]], r: 0.62 }],
    vents: [[28, -33], [35, -33], [-56, -6], [40, -18]], predators: hunters([-56, -2.4], [-17, -7], [23, -5.4], [59, -4], [31, -28]),
    homes: [[-61, 1], [61, 1], [-40, 3], [44, 3.6], [-8, 3], [8, 2], [-4, -11], [40, -12], [-18, 3], [22, 3]],
  },
];
export const FIRST_MAP: PartyMap = MAPS[0]!;
/** `full`: somebody in the room has the full game. */
export const isOpen = (map: PartyMap, full: boolean): boolean => full || !map.paid;
export const mapsFor = (full: boolean): readonly PartyMap[] => MAPS.filter((m) => isOpen(m, full));
export const mapOf = (id: string): PartyMap | undefined => MAPS.find((m) => m.id === id);
