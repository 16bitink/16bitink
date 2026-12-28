/** Each region of the open sea is wider, deeper and roomier than the one before. The maps are drawn at one scale, and this lays them out: every plan coordinate goes through here once. Plain numbers, no graphics. */
import type { Block, Crystal, Point, Terrain, Tunnel } from '../levels/types';

/** Where the regions begin and end on the plan, and in the sea. The second are borders of pieces too, see `piece.ts`. */
const PLAN = [0, 320, 704, 1088, 1408, 1728] as const;
export const EDGES = [0, 320, 832, 1472, 2176, 2944] as const;
/** How much deeper and roomier each one is. */
const ROOM = [1, 1.2, 1.35, 1.5, 1.6] as const;
/** The room changes over this far to each side of a border, in plan units: all in the dark passage. */
const RAMP = 34;
/** Depth is counted from here down. What stands out of the water keeps its height. */
const SURFACE = 6.5;

const regionAt = (x: number): number => Math.max(0, PLAN.findIndex((_, i) => i === PLAN.length - 2 || x < PLAN[i + 1]!));
const stretch = (i: number): number => (EDGES[i + 1]! - EDGES[i]!) / (PLAN[i + 1]! - PLAN[i]!);
/** How far along that is in the sea. */
export function alongAt(x: number): number {
  const i = regionAt(x);
  return EDGES[i]! + (x - PLAN[i]!) * stretch(i);
}
/** How much more room there is at this place of the plan. */
export function roomAt(x: number): number {
  const i = regionAt(x);
  const [here, before, after] = [ROOM[i]!, ROOM[i - 1] ?? ROOM[0], ROOM[i + 1] ?? ROOM[ROOM.length - 1]!];
  const [a, b] = [(x - PLAN[i]!) / RAMP, (PLAN[i + 1]! - x) / RAMP];
  if (i > 0 && a < 1) return (before + here) / 2 + ((here - before) / 2) * Math.max(0, a);
  if (i < ROOM.length - 1 && b < 1) return (after + here) / 2 + ((here - after) / 2) * Math.max(0, b);
  return here;
}
/** How much more room the water has at this place of the sea. */
export const roomIn = (region: number): number => ROOM[region]!;
export const deepAt = (x: number, y: number): number => (y >= SURFACE ? y : SURFACE - (SURFACE - y) * roomAt(x));

/** A place of the plan, in the sea. */
export const put = ([x, y]: Point): Point => [alongAt(x), deepAt(x, y)];
const middleOf = (path: readonly Point[]): number => (Math.min(...path.map(([x]) => x)) + Math.max(...path.map(([x]) => x))) / 2;
export const putWay = <T extends Tunnel>(t: T): T => ({ ...t, path: t.path.map(put), r: t.r * roomAt(middleOf(t.path)) });
const putBlock = ([a, b, c, d]: Block): Block => [alongAt(a), deepAt(a, b), alongAt(c), deepAt(c, d)];
export const putCrystal = (c: Crystal): Crystal => ({ ...c, x: alongAt(c.x), y: deepAt(c.x, c.y), r: c.r * roomAt(c.x) });
export const putThing = <T extends { readonly x: number; readonly y: number }>(t: T): T => ({ ...t, x: alongAt(t.x), y: deepAt(t.x, t.y) });
const putLine = (line: number | readonly Point[] | undefined): number | readonly Point[] | undefined => (typeof line === 'object' ? line.map(([x, v]): Point => [alongAt(x), v]) : line);

/** The whole plan, in the sea. */
export function layOut(t: Terrain): Terrain {
  return {
    ...t,
    ground: t.ground.map(put),
    masses: t.masses.map(([x, y, w, h]) => [(alongAt(x + w) + alongAt(x - w)) / 2, deepAt(x, y), (alongAt(x + w) - alongAt(x - w)) / 2, h * roomAt(x)] as const),
    caves: t.caves.map(putWay), cracks: (t.cracks ?? []).map(putWay), eels: (t.eels ?? []).map(putThing), vents: (t.vents ?? []).map(put),
    roots: (t.roots ?? []).map((r) => ({ ...putWay(r), ...(r.tip === undefined ? {} : { tip: r.tip * roomAt(r.path[0]![0]) }) })),
    blocks: (t.blocks ?? []).map(putBlock), halls: (t.halls ?? []).map(putBlock), pillars: (t.pillars ?? []).map(putBlock),
    ...(t.rough === undefined ? {} : { rough: putLine(t.rough)! }), ...(t.lit === undefined ? {} : { lit: putLine(t.lit)! }),
  };
}
