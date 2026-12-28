/** What each part of the open sea is remembered by: one great sight and one rare fish. Plain numbers, no graphics. */
import { floorBelow } from '../levels/field';
import type { Point } from '../levels/types';
import { put, roomAt } from './wide';

export interface Sight {
  /** Its picture is `sight_<key>`. */
  readonly key: string;
  /** The number of its part of the sea, see `AREAS`. */
  readonly area: number;
  readonly name: string;
  readonly line: string;
  /** Its foot stands on the ground below this spot. */
  readonly at: Point;
  readonly tall: number;
  /** Its width against its height. */
  readonly aspect: number;
  readonly light: string;
}
const laid = <T extends Pick<Sight, 'at' | 'tall'>>(s: T): T => ({ ...s, at: put(s.at), tall: s.tall * roomAt(s.at[0]) });
export const SIGHTS: readonly Sight[] = ([
  { key: 'snailhouse', area: 0, name: 'The Snail House', line: 'Somebody left the light on.', at: [22, -34.5], tall: 3.7, aspect: 1.19, light: '#ffb648' },
  { key: 'gems', area: 1, name: 'The Violet Crown', line: 'These crystals hum when you swim past.', at: [163, -44], tall: 5.4, aspect: 0.95, light: '#b07bff' },
  { key: 'castle', area: 2, name: 'The Coral Castle', line: 'Every window is lit. Who lives here?', at: [308, -36.5], tall: 7, aspect: 0.76, light: '#6fa8ff' },
  { key: 'cradle', area: 3, name: 'The Lantern Cradle', line: 'Four golden eggs sleep in the warm light.', at: [66, -4.5], tall: 4.6, aspect: 1.27, light: '#ffb05a' },
  { key: 'shell', area: 4, name: 'The Great Pearl Shell', line: 'The oldest pearl of the reef.', at: [95, -14], tall: 5, aspect: 0.92, light: '#ffd0f0' },
  { key: 'arch', area: 5, name: 'The Coral Arch', line: 'The gate of the reef. Swim through for luck!', at: [262, -3], tall: 6.4, aspect: 1, light: '#46ffe8' },
  { key: 'ring', area: 6, name: 'The Seed Ring', line: 'Each lantern holds the seed of a tree.', at: [574, -38.5], tall: 6.6, aspect: 1, light: '#c8ff6a' },
  { key: 'mushrooms', area: 7, name: 'The Amber Mushrooms', line: 'They have lit this passage for a thousand years.', at: [680, -35], tall: 5.6, aspect: 0.91, light: '#ffb02a' },
  { key: 'stump', area: 8, name: 'The Hollow Tree', line: 'Something golden still burns inside.', at: [426, -4], tall: 6, aspect: 1.18, light: '#ffc23a' },
  { key: 'boat', area: 9, name: 'The Flower Boat', line: 'It sank long ago. Now it is a garden.', at: [561, -12.5], tall: 5.4, aspect: 1.5, light: '#d8a0ff' },
  { key: 'geode', area: 10, name: 'The Heart of the Ice', line: 'A whole cave of light in one stone.', at: [980, -52.5], tall: 6, aspect: 1.06, light: '#7dffd0' },
  { key: 'star', area: 11, name: 'The Frozen Star', line: 'It fell from the sky and froze here.', at: [934, -39.5], tall: 5.8, aspect: 0.85, light: '#ffc85a' },
  { key: 'organ', area: 12, name: 'The Ice Organ', line: 'The current plays it, day and night.', at: [1068, -35.5], tall: 7, aspect: 0.77, light: '#a08bff' },
  { key: 'wave', area: 13, name: 'The Frozen Wave', line: 'It never got to break.', at: [815, -6.5], tall: 6.4, aspect: 1.13, light: '#7dfff0' },
  { key: 'spire', area: 14, name: 'The Flower Spire', line: 'Flowers that bloom only in the cold.', at: [963, -23], tall: 8, aspect: 0.53, light: '#ff9fd8' },
  { key: 'throne', area: 15, name: 'The Golden Throne', line: 'The Warden keeps it free. For whom?', at: [1289, -62.7], tall: 6.4, aspect: 0.8, light: '#ffc85a' },
  { key: 'clock', area: 16, name: 'The Star Clock', line: 'It still knows where every star is.', at: [1387, -41.3], tall: 7, aspect: 0.85, light: '#46ffd8' },
  { key: 'fountain', area: 17, name: 'The Old Fountain', line: 'A fountain under water. It never stopped.', at: [1211, -12.5], tall: 6.4, aspect: 0.9, light: '#ffd07a' },
  { key: 'cascade', area: 18, name: 'The Golden Cascade', line: 'Light runs down here like water.', at: [1582, -60], tall: 7, aspect: 0.68, light: '#ffb45a' },
  { key: 'harp', area: 19, name: 'The Pearl Harp', line: 'Nobody plays it. It plays anyway.', at: [1612, -26], tall: 6.4, aspect: 0.51, light: '#ffd9a0' },
] as readonly Sight[]).map(laid);

export interface RareFish { readonly area: number; readonly name: string; readonly color: string; /** Only comes out in the dark. */ readonly night?: true }
export const RARE: readonly RareFish[] = [
  { area: 0, name: 'Candlefin', color: '#ffb02a' }, { area: 1, name: 'Violet Flicker', color: '#a05aff', night: true }, { area: 2, name: 'Tunnel Ghost', color: '#d8e8ff' },
  { area: 3, name: 'Sugar Darter', color: '#ff9fd0' }, { area: 4, name: 'Pearl Dancer', color: '#ffe8d0' }, { area: 5, name: 'Sunny Jack', color: '#ffe02a' },
  { area: 6, name: 'Root Ember', color: '#ff5a2a' }, { area: 7, name: 'Moss Lantern', color: '#9cff3a', night: true }, { area: 8, name: 'Honey Leaf', color: '#ffc02a' },
  { area: 9, name: 'Blossom Tail', color: '#e08bff' }, { area: 10, name: 'Vault Star', color: '#5affd8', night: true }, { area: 11, name: 'Deep Frost', color: '#5aa8ff' },
  { area: 12, name: 'Organ Whisper', color: '#8a7aff' }, { area: 13, name: 'Cliff Spark', color: '#ff6a5a' }, { area: 14, name: 'Fjord Rose', color: '#ff5a9e', night: true },
  { area: 15, name: 'Royal Scale', color: '#c83aff' }, { area: 16, name: 'Clockwork Fin', color: '#3affc0' }, { area: 17, name: 'Lamplighter', color: '#ff9a2a', night: true },
  { area: 18, name: 'Golden Drifter', color: '#ffb83a' }, { area: 19, name: 'Velvet Moon', color: '#d86aff', night: true },
];
/** One more kind in each region that you only meet at night. */
export const NIGHT_FISH = [{ name: 'Moon Minnow', color: '#cfe0ff' }, { name: 'Dusk Leaf', color: '#8a6aff' }, { name: 'Polar Glimmer', color: '#6affb0' }, { name: 'Star Coin', color: '#f0f4ff' }, { name: 'Dream Lantern', color: '#ffe8c0' }] as const;

/** An ancient gate stands in every region, asleep until its three rune stones are found there. Between gates that are awake you travel in a moment. */
export interface AncientGate {
  readonly key: string;
  readonly name: string;
  /** Its foot stands on the ground below this spot. */
  readonly at: Point;
  readonly tall: number;
  readonly aspect: number;
  readonly light: string;
  /** Its rune stones, in open water. */
  readonly runes: readonly Point[];
}
export const RUNES = 3;
export const GATES: readonly AncientGate[] = ([
  { key: 'gate_reef', name: 'The Reef Gate', at: [114, -1], tall: 6, aspect: 1.04, light: '#ff6ad0', runes: [[50, -17], [167, -27], [257, -17]] },
  { key: 'gate_forest', name: 'The Forest Gate', at: [582, -1], tall: 6, aspect: 1.04, light: '#6dff5a', runes: [[355, -27], [469, -11], [610, -7]] },
  { key: 'gate_ice', name: 'The Ice Gate', at: [934, 0], tall: 6, aspect: 1, light: '#5ac8ff', runes: [[739, -27], [847, -37], [1030, -21]] },
  { key: 'gate_city', name: 'The City Gate', at: [1238, -1.5], tall: 6, aspect: 1, light: '#ffc04a', runes: [[1123, -27], [1261, -23], [1387, -11]] },
  { key: 'gate_heart', name: 'The Pearl Gate', at: [1534, -28], tall: 6, aspect: 0.97, light: '#ff9fb8', runes: [[1470, -56], [1621, -50], [1590, -18]] },
] as readonly AncientGate[]).map(laid).map((g) => ({ ...g, runes: g.runes.map(put) }));
/** The middle of the ring, from the foot, against the height of the picture; and how wide the ring is open. */
export const RING = { up: 0.55, half: 0.255 } as const;
/** Rune stones are kept by number, gate after gate. */
export const runesOf = (gate: number, found: ReadonlySet<number>): number => GATES[gate]!.runes.filter((_, k) => found.has(gate * RUNES + k)).length;
export const isAwake = (gate: number, found: ReadonlySet<number>): boolean => runesOf(gate, found) === RUNES;
/** Where a gate carries you: to every other one that is awake. */
export const waysFrom = (gate: number, found: ReadonlySet<number>): number[] => (isAwake(gate, found) ? GATES.flatMap((_, i) => (i !== gate && isAwake(i, found) ? [i] : [])) : []);
/** The middle of the ring of a gate: where you leave from and arrive. */
export function gateMiddle(field: Parameters<typeof floorBelow>[0], gate: number): Point {
  const { at: [x, y], tall } = GATES[gate]!;
  return [x, floorBelow(field, x, y) + tall * RING.up];
}
