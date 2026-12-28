/** The open sea: one long stretch of water with regions side by side. Plain numbers, no graphics. */
import type { BiomeName } from '../engine/biomes';
import { outlineOf } from '../levels/field';
import type { Block, Crystal, Goal, LevelDef, Point, Predator, Secret, Terrain, Tunnel } from '../levels/types';
import { MAPS, type PartyMap } from '../party/maps';
import { CITY, FROZEN, type FarRegion } from './farSea';
import { EEL_HOLES, EEL_ROOTS, LAIRS } from './lairs';
import { SIGHTS } from './sights';
import { PETAL_PLAN, WARM_CAVES, WARM_CRABS, WARM_FROM, WARM_GROUND, WARM_TO } from './warmDeep';
import { TELLERS } from './tale';
import { alongAt, deepAt, EDGES, layOut, put, putCrystal, putThing, putWay, roomAt } from './wide';

const mapOf = (id: string): PartyMap => MAPS.find((m) => m.id === id)!;
const at = (dx: number) => ([x, y]: Point): Point => [x + dx, y];
const along = (dx: number) => <T extends Tunnel>(t: T): T => ({ ...t, path: t.path.map(at(dx)) });
/** The regions and how far each map is moved. A mountain lies between any two. */
const REEF = { map: mapOf('p-coral-kingdom'), by: 130 };
const FOREST = { map: mapOf('p-old-forest'), by: 510 };
const ICE = { map: FROZEN, by: 898 };
const TOWN = { map: CITY, by: 1278 };
interface Laid { readonly map: PartyMap | FarRegion; readonly by: number }
const all: readonly Laid[] = [REEF, FOREST, ICE, TOWN];
const slide = (dx: number) => ([a, b, c, d]: Block): Block => [a + dx, b, c + dx, d];

export interface Region {
  readonly biome: BiomeName; readonly name: string; readonly from: number; readonly to: number;
  /** The crystal in the passage to the next region, and the size that breaks it. */
  readonly pass?: { readonly door: number; readonly need: number };
  /** Rock over all of it: nothing flies there. */
  readonly roofed?: true;
}
/** They meet in the dark passages, at the crystals, where nobody sees the rock change. The borders are borders of pieces too. */
export const REGIONS: readonly Region[] = [
  { biome: 'reef', name: 'The Glowing Reef', from: 0, to: EDGES[1], pass: { door: 6, need: 4 } },
  { biome: 'forest', name: 'The Drowned Forest', from: EDGES[1], to: EDGES[2], pass: { door: 15, need: 6 } },
  { biome: 'ice', name: 'The Frozen Sea', from: EDGES[2], to: EDGES[3], pass: { door: 16, need: 8 } },
  { biome: 'city', name: 'The Sunken City', from: EDGES[3], to: EDGES[4] },
  { biome: 'heart', name: 'The Warm Deep', from: EDGES[4], to: EDGES[5], roofed: true },
];
export const regionAt = (x: number): Region => REGIONS.find((r) => x < r.to) ?? REGIONS[REGIONS.length - 1]!;
export const BORDERS = REGIONS.slice(0, -1).map((r) => r.to);
/** On the plan: the borders with a mountain on them. All below is drawn on the plan, and `wide.ts` lays it out. */
const MOUNTAINS = [320, 704, 1088] as const;

/** So far to each side of a border the two regions run into each other: rock, plants, colours and fish. */
export const MIX = 34;
const ease = (k: number): number => {
  const v = Math.max(0, Math.min(1, k));
  return v * v * (3 - 2 * v);
};
/** 0 to 1: how much of what lives here belongs to that region. All regions together make 1. */
export function shareOf(region: number, x: number): number {
  const { from, to } = REGIONS[region]!;
  const past = (border: number): number => ease((x - border) / (2 * MIX) + 0.5);
  return (region === 0 ? 1 : past(from)) - (region === REGIONS.length - 1 ? 0 : past(to));
}

/** The dark way through a mountain, with a wide spot to rest just before its crystal. */
const passage = (x: number): readonly Tunnel[] => [
  { path: [[x - 76, -7], [x - 58, -20], [x - 30, -29], [x, -33], [x + 30, -29], [x + 58, -20], [x + 78, -9.5]], r: 3.1 },
  { path: [[x - 24, -30.5], [x - 12, -32]], r: 5.5 },
];

const WATER: Terrain = {
  // Nothing grows where something of its own stands.
  bare: [...[...SIGHTS, ...TELLERS].map((s) => s.at), ...LAIRS.flatMap((l) => (l.drops ?? []).map((d) => d.plate))],
  ...layOut({
  biome: 'reef',
  world: { left: 0, right: EDGES[5], bottom: -110, top: 9 },
  surface: 6.5, sky: 16, weather: 'morning',
  ground: all.flatMap(({ map, by }, i) => [...map.ground.map(at(by)), ...(MOUNTAINS[i] ? [[MOUNTAINS[i], -20] as Point] : [])]).filter(([x]) => x < WARM_FROM).concat(WARM_GROUND),
  // One rock of the reef is left out: its giant needs the room.
  masses: [...all.flatMap(({ map, by }) => map.masses.map(([x, y, w, h]) => [x + by, y, w, h] as const)).filter(([x]) => x !== 239.5), ...MOUNTAINS.map((x) => [x, -10, 54, 34] as const)],
  roots: [...[REEF, FOREST].flatMap(({ map, by }) => (map.roots ?? []).map(along(by))), ...EEL_ROOTS],
  eels: EEL_HOLES,
    blocks: (CITY.blocks ?? []).map(slide(TOWN.by)), halls: (CITY.halls ?? []).map(slide(TOWN.by)), pillars: (CITY.pillars ?? []).map(slide(TOWN.by)),
  caves: [...all.flatMap(({ map, by }) => map.caves.map(along(by))), ...MOUNTAINS.flatMap(passage), ...WARM_CAVES],
  cracks: [REEF, FOREST].flatMap(({ map, by }) => (map.cracks ?? []).map(along(by))),
  vents: all.flatMap(({ map, by }) => (map.vents ?? []).map(at(by))),
  // The city is worked stone, and its old lamps still burn. It begins inside the last mountain.
  rough: [[0, 1], [1078, 1], [1098, 0.15], [1388, 0.15], [1430, 0.35], [WARM_TO, 0.35]],
  lit: [[0, 0], [1078, 0], [1130, 0.34], [1388, 0.34], [1440, 0.85], [WARM_TO, 0.85]],
  }),
};

/** A cracked wall: from a spot in the water, the way to it, and how far the room behind it goes into the rock. */
function hollow(planX: number, planY: number, [ux, uy]: Point, planDeep: number): Secret {
  const [[x, y], room] = [put([planX, planY]), roomAt(planX)];
  const deep = planDeep * room;
  const { outline } = outlineOf(WATER);
  let far = 0;
  while (outline(x + ux * far, y + uy * far) > 0 && far < 16) far += 0.1;
  const [cx, cy] = [x + ux * far, y + uy * far];
  return { x: cx, y: cy, r: 1.5 * room, caves: [{ path: [[cx - ux, cy - uy], [cx + ux * deep, cy + uy * deep]], r: 2.3 * room }] };
}
const DOWN: Point = [0, -1];
const UP: Point = [0, 1];
const LEFT: Point = [-1, 0];
const RIGHT: Point = [1, 0];
const SECRETS: readonly Secret[] = [
  hollow(65, -18, DOWN, 4), hollow(262, 1.5, RIGHT, 9), hollow(150, -22, DOWN, 4.5), hollow(302, -29, UP, 6),
  hollow(380, 2.5, LEFT, 9), hollow(515, -21, DOWN, 5), hollow(440, -13, DOWN, 5), hollow(589, -17, DOWN, 5),
  // The far regions. Saved fish know these by number, so new ones go last.
  hollow(824, -6, DOWN, 5), hollow(904, -11, DOWN, 5), hollow(918, -36, DOWN, 6), hollow(980, -12, DOWN, 5),
  hollow(1170, -33.1, LEFT, 7), hollow(1254, -39.7, DOWN, 3.5), hollow(1390, -34.4, RIGHT, 6), hollow(1210, -58.2, LEFT, 6),
  hollow(1476, -24, DOWN, 5), hollow(1544, -20, UP, 6),
];
const inside = ({ caves }: Secret): Point => caves![0]!.path[1]!;

/** Crystals over the deep ways. A deep way is only shut to fish too small for it, so nobody is ever caught behind one. Each sits in the middle of its tunnel: a little to the side, and small fish slip past. */
const shut = (need: number, r: number) => ([x, y]: Point): Crystal => ({ x, y, r, need });
const CRYSTALS: readonly Crystal[] = ([
  ...([[12.5, -16.5], [35.5, -17]] as const).map(shut(3, 2.9)),
  ...([[102, -25], [191.5, -26], [224.5, -25], [248, -22]] as const).map(shut(4, 3)),
  shut(4, 3.4)([320, -33]),
  ...([[392, -22], [419, -21], [463.5, -23.5]] as const).map(shut(5, 3)),
  ...([[572, -26], [604, -23], [628, -22.5]] as const).map(shut(6, 3)),
  // Under the ground, where a way opened earlier meets a deeper one. Last in the list: a saved fish knows its broken crystals by number.
  shut(4, 3)([47.5, -29]), shut(6, 3)([621.5, -34.5]),
  // The passages to the Frozen Sea and to the Sunken City, then the deep ways there.
  shut(6, 3.4)([704, -33]), shut(8, 3.4)([1088, -33]),
  ...([[836, -40.5], [893, -43], [952.5, -43], [994, -43]] as const).map(shut(7, 3.6)),
  ...([[1222, -48.3], [1302, -47.6], [1346, -46.3]] as const).map(shut(9, 4.4)),
  ...PETAL_PLAN,
] as readonly Crystal[]).map(putCrystal);

/** The wider seas have more of them, set down in the sea itself, where it was still empty. */
const more = (size: number, ...spots: readonly Point[]): Predator[] => spots.map(([x, y]) => ({ x, y, size }));
const hunters = (size: number, ...spots: readonly Point[]): Predator[] => spots.map(put).map(([x, y]) => ({ x, y, size }));
/** By region, and by the area they live in: clearly bigger than you when you arrive. Each is a meal once you have outgrown it. */
export const HUNTERS: readonly (readonly Predator[])[] = [
  [
    ...hunters(0.55, [48, -7], [70, -4], [90, -1]), ...hunters(0.72, [61.5, -13], [100, -9], [140, -11], [178, -14]), ...hunters(0.95, [222, -4], [206, -9], [170, -24]),
    ...hunters(1.2, [128, -18], [112, -51], [160, -39.5], [303, -32]),
  ],
  [
    ...hunters(1.35, [384, 2], [430, -13], [478.5, -8.5], [500, -13], [548, 1], [592, -7]), ...hunters(1.6, [530, -18], [612, -14]),
    ...hunters(1.9, [447.5, -34], [500, -41], [478, -49.5], [560, -40], [580, -49], [690, -32]),
    ...more(1.45, [757, 2], [441, -13], [645, -10], [457, 2], [725, 2], [621, -19]), ...more(1.9, [545, -46]),
  ],
  [
    ...hunters(1.85, [800, 2], [892, -4], [975, -5]), ...hunters(2.2, [845, -11], [856, -16], [938, -21], [962, -19], [1000, -8], [860, -35.5], [920, -36], [980, -33]),
    ...hunters(2.6, [868, -48.8], [974, -48.4], [1074, -32]),
    ...more(2.05, [1373, 2], [925, 2], [1249, 2], [1101, 2], [1193, -22], [1017, 2]), ...more(2.4, [1393, -34], [1149, -58], [1049, -52], [1245, -58], [1317, -43]),
  ],
  [
    ...hunters(2.45, [1218, -5], [1340, -9], [1378, -5]), ...hunters(2.8, [1220, -11], [1282, -13], [1318, -13], [1177, -33.1], [1218, -35.7], [1299, -37], [1382, -34.4]),
    // They stand among the statues until you come close.
    ...hunters(3.1, [1256, -35.7], [1342, -33.1], [1236, -58.2], [1352, -58.2]).map((h) => ({ ...h, asleep: true as const })),
    ...more(2.6, [1853, 2], [1941, 2], [1589, 2], [1669, 2], [1541, -46], [1597, -34]), ...more(2.9, [2081, -55], [1993, -55], [1721, -55], [1889, -58]), ...more(3.2, [2097, -91], [1745, -94]),
  ],
  [...hunters(3.15, [1520, -55], [1604, -20]), ...hunters(3.6, [1546, -21]),
    ...more(3.3, [2357, -34], [2573, -34], [2417, -37], [2381, -94]), ...more(3.6, [2577, -97], [2669, -88], [2325, -85])],
];

/** A part of the sea with fish of its own size. You choose where to eat: they do not grow with you. */
export interface Area { readonly name: string; readonly sizes: readonly [least: number, most: number]; readonly from: number; readonly to: number; /** Only below this. */ readonly under?: number }
const plan = (name: string, sizes: Area['sizes'], from: number, to: number, under?: number): Area => ({ name, sizes, from: alongAt(from), to: alongAt(to), ...(under === undefined ? {} : { under: deepAt((from + to) / 2, under) }) });
/** The first that fits counts, so the deep ones come before the water above them. In each region some fish are a meal for whoever just arrived, and some are not. */
export const AREAS: readonly Area[] = [
  plan('The Little Caves', [0.4, 0.7], 0, 52, -19),
  plan('The Reef Caves', [0.65, 0.95], 52, 244, -28),
  plan('The First Dark Passage', [0.7, 1], 244, 384, -10.5),
  plan('The Nursery', [0.17, 0.32], 0, 88),
  plan('The Coral Gardens', [0.26, 0.5], 88, 184),
  plan('The Sunny Arches', [0.42, 0.72], 184, 320),
  plan('The Deep Roots', [1.1, 1.55], 384, 628, -27),
  plan('The Second Dark Passage', [1.1, 1.5], 628, 768, -10.5),
  plan('The Old Trees', [0.75, 1.2], 320, 500),
  plan('The Tangled Bay', [0.9, 1.35], 500, 704),
  plan('The Frozen Vaults', [1.65, 2.3], 830, 1004, -44),
  plan('The Frozen Deep', [1.45, 2.1], 768, 1012, -27),
  plan('The Third Dark Passage', [1.45, 2.05], 1012, 1148, -10.5),
  plan('The Broken Cliffs', [1.1, 1.7], 704, 892),
  plan('The Blue Fjord', [1.25, 1.85], 892, 1088),
  plan('The Throne Room', [2, 2.75], 1200, 1408, -48.9),
  plan('The Old Halls', [1.75, 2.5], 1148, 1408, -24.5),
  plan('The Lamp Streets', [1.5, 2.25], 1088, 1408),
  plan('The Violet Deep', [1.7, 2.95], WARM_FROM, WARM_TO, -37),
  plan('The Warm Halls', [1.4, 2.6], WARM_FROM, WARM_TO),
];
export const areaAt = (x: number, y: number): Area => AREAS.find((a) => x >= a.from && x < a.to && (a.under === undefined || y < a.under)) ?? AREAS[17]!;

/** A spot to wake up at, beside glowing coral. The first is where you begin. */
export const HOMES: readonly Point[] = ([[8, -3], [84, -16], [146, -21], [213, -10], [309, -32], [385, 1.5], [448, -11], [520, -21], [618, -13],
  [693, -32], [781, -7], [866, -19], [904, -6], [940, -20], [1006, -9], [1077, -32], [1160, -6], [1225, -10], [1286, -17], [1361, -10], [1262, -35.7], [1446, -50], [1640, -46]] as const).map(put);

/** One job in each region, beside growing. */
export interface Story { readonly id: string; /** Said when it is done. */ readonly cheer: string; readonly region: number; readonly goal: Goal; readonly start: Point }
const spots = (...at: readonly Point[]): readonly Point[] => at.map(put);
export const STORIES: readonly Story[] = [
  { id: 'reef-family', cheer: 'The whole family is home!', region: 0, goal: { kind: 'fry', at: spots([24, -7.5], [118, -12], [174.5, -13], [208, 1.6], [232, -8]) }, start: put([128, -19]) },
  { id: 'forest-flowers', cheer: 'The forest is awake!', region: 1, goal: { kind: 'lanterns', at: spots([432, -12], [484, -11.5], [507, -20], [547, -14], [596, -17]) }, start: put([385, 1.5]) },
  { id: 'ice-family', cheer: 'Nobody is frozen any more!', region: 2, goal: { kind: 'fry', at: spots([800, -14], [858, -34.5], [885, -18], [945, -32], [992, -7]), frozen: true }, start: put([904, -6]) },
  { id: 'city-treasures', cheer: 'The city has its gold back!', region: 3, goal: { kind: 'relics', at: spots([1214, -11], [1243, -16], [1290, -8], [1309, -41], [1366, -31.8]) }, start: put([1160, -6]) },
];

const DEEP_PEARLS = spots([22, -32], [118, -52], [203, -48], [292, -29.5], [404, -35.5], [475, -50], [628, -30]);
const FAR_PEARLS = spots([873, -45.5], [972, -45.5], [853, -1.5], [1180, -27.8], [1252, 0.8], [1240, -54.2], [1338, -54.2], [1388, -29.1]);
const WARM_PEARLS = spots([1532, -57], [1601, -55], [1532, -14], [1700, -47]);
/** Twelve sizes. How many of them you can reach is in `limits.ts`. */
export const SEA_SIZES = [0.42, 0.56, 0.76, 1, 1.2, 1.4, 1.65, 1.9, 2.2, 2.5, 2.85, 3.2] as const;
export const OPEN_SEA: LevelDef = {
  ...WATER,
  id: 'open-sea', number: 5, name: 'The Open Sea', goal: { kind: 'grow' },
  brief: 'One fish, one sea. Grow as long as you like.', tip: '',
  full: SEA_SIZES.length, sizes: SEA_SIZES, points: [0, 80, 300, 750, 1500, 2600, 4200, 6400, 9200, 12600, 16000, 20000],
  start: [8, 0],
  secrets: SECRETS, crystals: CRYSTALS, currents: [],
  springs: [{ x: 171, y: -6.2, half: 1.7 }, { x: 491, y: -19, half: 1.7 }].map(putThing),
  pearls: [...DEEP_PEARLS, ...SECRETS.slice(0, 8).map(inside), ...FAR_PEARLS, ...SECRETS.slice(8, 16).map(inside), ...WARM_PEARLS, ...SECRETS.slice(16).map(inside)],
  predators: [],
};
/** Crabs by region, from the two maps. */
export const CRABS = [...all.map(({ map, by }) => (map.crabs ?? []).map((c) => ({ ...c, x: c.x + by }))), WARM_CRABS].map((some) => some.map((c) => ({ ...putThing(c), size: c.size * roomAt(c.x) })));
export const STINGERS: readonly (readonly Point[])[] = [[], spots([442, 1.5], [494, 1], [544, -3], [588, 1]), [], [], []];
