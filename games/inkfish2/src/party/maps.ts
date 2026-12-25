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
    // One big island in the middle: you chase each other round it.
    ...COMMON, id: 'p-ring-reef', number: 2, name: 'Ring Reef', size: 'small',
    world: { left: -32, right: 32, bottom: -22, top: 9 }, weather: 'night', start: [-26, 1],
    ground: [[-32, -4], [-20, -12.5], [0, -15.5], [20, -12.5], [32, -4]],
    masses: [[0, -3.8, 12, 4.4]],
    caves: [], cracks: [{ path: [[-15, -3.4], [15, -4]], r: 0.62 }],
    vents: [[-10, -14], [11, -14]], predators: hunters([-18, -6], [18, -6]),
    homes: [[-26, 1], [26, 1], [-7, 4], [7, 4], [-8, -11.5], [8, -11.5]],
  },
  {
    // Pillars with a gate at the foot of each: many corners to turn behind.
    ...COMMON, id: 'p-sunken-gates', number: 3, name: 'Sunken Gates', size: 'small',
    world: { left: -33, right: 33, bottom: -21, top: 9 }, weather: 'storm', start: [-26, 0],
    ground: [[-33, -3], [-22, -11], [0, -13.5], [22, -11], [33, -3]],
    masses: [[-14, -6, 2.8, 7.4], [14, -6, 2.8, 7.4], [0, 0, 5, 2.1]],
    caves: [{ path: [[-18, -8.4], [-10, -8.4]], r: 2.1 }, { path: [[10, -8.4], [18, -8.4]], r: 2.1 }],
    cracks: [{ path: [[-7, 0.1], [7, -0.1]], r: 0.62 }],
    vents: [[-3, -13], [23, -11]], predators: hunters([-4, -7], [23, -4]),
    homes: [[-27, 0], [27, 1], [-7, 4.4], [7, 4.4], [-7, -10], [7, -10]],
  },
  {
    // Great roots reach into the water from both sides, and a tunnel runs below them all.
    ...COMMON, id: 'p-root-hall', number: 4, name: 'Root Hall', size: 'medium', paid: true, biome: 'forest',
    world: { left: -48, right: 48, bottom: -29, top: 9 }, weather: 'fireflies', start: [-41, 1],
    ground: [[-48, -4], [-33, -11], [-14, -13], [0, -15], [14, -13], [33, -11], [48, -4]],
    masses: [],
    roots: [
      { path: [[1, -18], [1.6, -8], [0, 0.6]], r: 3, tip: 1.8 },
      { path: [[-30, -14], [-27, -4], [-20, 0.4], [-11, 1.2]], r: 1.7, tip: 0.7 }, { path: [[29, -14], [26, -5], [19, -1.6], [11, -3]], r: 1.7, tip: 0.7 },
    ],
    caves: [{ path: [[-22, -11], [-17, -21], [0, -23], [17, -21], [22, -11]], r: 2.2 }],
    cracks: [{ path: [[-5, -5], [7, -5]], r: 0.62 }],
    vents: [[-8, -24.6], [9, -24.6], [-38, -9]], predators: hunters([-14, -6], [15, -8], [37, -3]),
    homes: [[-41, 1], [41, 1], [-31, 3.6], [31, 3], [-7, 4.4], [7, 4], [-7, -9], [-37, -5]],
  },
  {
    // Shallow shelves on both sides of a deep trench. The end of a round is a fight up and down.
    ...COMMON, id: 'p-deep-trench', number: 5, name: 'Deep Trench', size: 'medium', paid: true,
    world: { left: -48, right: 48, bottom: -30, top: 9 }, start: [-42, 1],
    ground: [[-48, -4], [-30, -8], [-15, -8], [-9, -24], [9, -24], [15, -8], [30, -8], [48, -4]],
    masses: [[-29, -0.4, 5, 2], [29, 0.6, 4.4, 1.8], [0, 0.4, 4, 1.6], [0, -12.5, 3.4, 1.8]],
    caves: [{ path: [[-7, -19], [-20, -18], [-25, -7]], r: 2.2 }, { path: [[7, -17], [20, -16], [25, -7]], r: 2.2 }],
    cracks: [{ path: [[-36, -0.4], [-22, -0.4]], r: 0.62 }],
    vents: [[-3, -23], [4, -23], [38, -6]], predators: hunters([-19, -3], [20, -3.5], [2, -18]),
    homes: [[-42, 1], [42, 1], [-19, 4], [19, 4], [-6, -5], [6, -5], [-37, 3], [37, 4]],
  },
  {
    // Two islands stand out of the water with a grotto through each, and a long cave joins the ends.
    ...COMMON, id: 'p-grand-reef', number: 6, name: 'Grand Reef', size: 'large', paid: true,
    world: { left: -70, right: 70, bottom: -36, top: 9 }, weather: 'morning', start: [-63, 0],
    ground: [[-70, -4], [-53, -12], [-34, -13.5], [-18, -10.5], [0, -18], [18, -10.5], [34, -13.5], [53, -12], [70, -4]],
    masses: [[-34, 4.8, 8.5, 6.4], [34, 4.8, 8.5, 6.4], [-14, -1, 4.4, 1.8], [14, 0.4, 4, 1.7], [0, -9, 5, 2.2], [-54, -1.6, 4, 1.8], [54, -1, 4, 1.8]],
    caves: [
      { path: [[-44, 1.4], [-24, 1.4]], r: 2.2 }, { path: [[24, 1.4], [44, 1.4]], r: 2.2 },
      { path: [[-48, -11], [-41, -23], [-16, -26], [0, -26]], r: 2.2 }, { path: [[0, -26], [16, -26], [41, -23], [48, -11]], r: 2.2 },
      { path: [[0, -16], [0, -25]], r: 2.4 }, { path: [[-3, -26.4], [3, -26.4]], r: 4 },
    ],
    cracks: [{ path: [[-7.5, -9], [7.5, -9]], r: 0.62 }],
    vents: [[-2, -30], [3, -30], [-34, -13], [35, -13]], predators: hunters([-58, -6], [-20, -6], [21, -6], [58, -5.5], [0, -26]),
    homes: [[-63, 0], [63, 0], [-48, 3], [48, 3], [-7, 4], [7, 4], [-7, -13], [7, -13], [-28, -8], [28, -8]],
  },
  {
    // Rock needles rise from the seabed, and three shafts lead down to one big hall.
    ...COMMON, id: 'p-frozen-fjord', number: 7, name: 'Frozen Fjord', size: 'large', paid: true, biome: 'ice',
    world: { left: -68, right: 68, bottom: -38, top: 9 }, weather: 'aurora', start: [-61, 0],
    ground: [[-68, -3], [-53, -11], [-36, -12.5], [-20, -11], [-8, -16], [8, -16.5], [20, -11], [36, -13], [53, -11], [68, -3]],
    masses: [[0, -2.6, 8, 3], [-47, -0.6, 4.6, 1.9], [48, 0, 4.4, 1.8]],
    roots: [
      { path: [[-33, -16], [-32, -7], [-33, 1.6]], r: 2.4, tip: 1 }, { path: [[-20, -14], [-19, -7], [-20, -2]], r: 1.9, tip: 0.8 },
      { path: [[21, -14], [20, -6], [21, -0.6]], r: 2, tip: 0.8 }, { path: [[34, -16], [35, -8], [34, 0.8]], r: 2.4, tip: 1 },
    ],
    caves: [
      { path: [[-46, -11], [-44, -23], [-24, -27], [-6, -27.5]], r: 2.2 }, { path: [[6, -27.5], [24, -27], [43, -23], [46, -11]], r: 2.2 },
      { path: [[0, -15], [0, -25]], r: 2.4 }, { path: [[-6, -28], [6, -28]], r: 4.6 },
    ],
    cracks: [{ path: [[-10.5, -2.6], [10.5, -2.6]], r: 0.62 }],
    vents: [[-5, -32.4], [5, -32.4], [-56, -9], [27, -12]], predators: hunters([-55, -4], [-26, -4], [27, -5], [56, -4], [0, -28]),
    homes: [[-61, 0], [61, 0], [-40, 3.8], [41, 4], [-8, 4], [8, 4], [-8, -12], [8, -12], [-26, 3], [27, 3]],
  },
];
export const FIRST_MAP: PartyMap = MAPS[0]!;
/** `full`: somebody in the room has the full game. */
export const isOpen = (map: PartyMap, full: boolean): boolean => full || !map.paid;
export const mapsFor = (full: boolean): readonly PartyMap[] => MAPS.filter((m) => isOpen(m, full));
export const mapOf = (id: string): PartyMap | undefined => MAPS.find((m) => m.id === id);
