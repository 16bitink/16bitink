/** The last region: the Warm Deep, drawn on the plan of `wide.ts`. What the game itself reads is laid out already. Round halls in solid rock, joined to one great circle, so its waves carry you round. Measured in the open sea itself. Plain numbers, no graphics. */
import type { CrabHome, Crystal, Point, Tunnel } from '../levels/types';
import { put, putCrystal, putWay } from './wide';

export const WARM_FROM = 1408;
export const WARM_TO = 1728;
/** Where every wave comes from, and where the story ends. */
export const SOURCE = put([1692, -35]);

/** Rock all the way up: there is no water over it, and no sky. */
export const WARM_GROUND: readonly Point[] = [[1408, -5], [1420, 4], [1438, 17], [WARM_TO, 17]];

/** The lower way leads to the light, the upper way leads back. */
export const WARM_CAVES: readonly Tunnel[] = [
  // Behind the Throne Room.
  { path: [[1366, -57.6], [1400, -57.6], [1420, -56], [1436, -52]], r: 4.7 },
  { path: [[1438, -51], [1458, -51]], r: 8.6 },
  { path: [[1458, -51], [1478, -54], [1496, -55.5]], r: 5.2 },
  { path: [[1498, -56], [1524, -56]], r: 7.8 },
  { path: [[1524, -56], [1546, -53], [1568, -53]], r: 5.2 },
  { path: [[1570, -53], [1594, -53]], r: 8.8 },
  { path: [[1594, -53], [1612, -50], [1628, -48]], r: 5.4 },
  { path: [[1632, -47], [1648, -46]], r: 8.4 },
  // The last hall.
  { path: [[1650, -44], [1664, -38], [1678, -35]], r: 5.2 },
  { path: [[1688, -35], [1697, -35]], r: 16.5 },
  // Up, and back over all of it.
  { path: [[1642, -44], [1640, -30], [1626, -20]], r: 5.2 },
  { path: [[1624, -19], [1600, -19]], r: 8.8 },
  { path: [[1600, -19], [1578, -21], [1562, -20]], r: 5.2 },
  { path: [[1558, -20], [1528, -20]], r: 9 },
  { path: [[1528, -20], [1506, -23], [1490, -23]], r: 5.2 },
  { path: [[1488, -23], [1464, -23]], r: 8.6 },
  { path: [[1464, -23], [1450, -32], [1448, -46]], r: 5.2 },
  // A short way down through the middle.
  { path: [[1558, -22], [1571, -36], [1578, -48]], r: 5 },
];

/** A door of petals. No fish is strong enough for one: it opens by itself, for good, when a wave comes by and you are there. */
const petals = (x: number, y: number, r: number): Crystal => ({ x, y, r, need: 99, petals: true });
/** In the order of the story: the way in, two on the way round, and the last one. */
export const PETAL_PLAN: readonly Crystal[] = [petals(1400, -57.6, 5.4), petals(1546, -53.2, 5.9), petals(1571, -36, 5.8), petals(1664, -38, 5.9)];
export const PETALS = PETAL_PLAN.map(putCrystal);

/** Where a wave takes you: along these ways, from the first point to the last. */
export const VEINS: readonly Tunnel[] = ([
  { path: [[1464, -23], [1450, -32], [1448, -46], [1458, -51], [1496, -55.5], [1524, -56], [1546, -53], [1594, -53], [1628, -48], [1648, -46], [1664, -38], [1680, -35]], r: 7 },
  { path: [[1648, -46], [1640, -30], [1624, -19], [1600, -19], [1578, -21], [1558, -20], [1528, -20], [1506, -23], [1464, -23]], r: 7 },
] as readonly Tunnel[]).map(putWay);
export const WARM_CRABS: readonly CrabHome[] = [{ x: 1512, y: -58, size: 1.6 }, { x: 1612, y: -22, size: 1.6 }];

/** What the friends of the story played is still heard down here: four songs, each in its own hall. */
const at = (x: number, y: number): Point => put([x, y]);
export const SONGS = [
  { key: 'horn', of: 'Shelly', at: at(1511, -52.5) }, { key: 'pipe', of: 'Pebble', at: at(1586, -48.5) }, { key: 'hand', of: 'Tock', at: at(1612, -16) }, { key: 'seed', of: 'Moss', at: at(1476, -19.5) },
] as const satisfies readonly { readonly key: 'horn' | 'seed' | 'pipe' | 'hand'; readonly of: string; readonly at: Point }[];
