/**
 * A road drawn along roads already built (docs/inkroad-build.md "Selecting and rebuilding part of a road"): which
 * parts of the drawn path run along them, cutting those roads where the overlap starts and ends, and which pieces
 * the overlap then covers. Pure: networks in, networks out.
 */
import { draftOf, finish } from './netCore';
import { healNode, nodeAtCell, splitAt } from './netEdit';
import { cellsLength, key } from './netPlan';
import { sameCell } from './geom';
import type { Cell, Road } from './types';
import type { Network } from './trafficTypes';

/** A stretch of the drawn path: along a built ground road, or over new ground. */
export interface Run { readonly cells: readonly Cell[]; readonly along: boolean }

/** A leftover shorter than this (cells) between the overlap's end and a node is taken into the rebuild. */
const MIN_LEFT = 2;

const edgeKey = (a: Cell, b: Cell): string => (a.gx < b.gx || (a.gx === b.gx && a.gy < b.gy) ? `${key(a)}|${key(b)}` : `${key(b)}|${key(a)}`);
const ground = (roads: readonly Road[]): Road[] => roads.filter((r) => !r.flyover && r.level === 0);

/** Every edge of the ground roads, for a quick "is this built?". */
function builtEdges(roads: readonly Road[]): Map<string, Road> {
  const out = new Map<string, Road>();
  for (const r of ground(roads)) for (let i = 1; i < r.cells.length; i++) out.set(edgeKey(r.cells[i - 1]!, r.cells[i]!), r);
  return out;
}

/** The path cut into runs where it joins or leaves built roads (each run shares its end cell with the next). */
export function runsOf(roads: readonly Road[], cells: readonly Cell[]): Run[] {
  const built = builtEdges(roads);
  const out: Run[] = [];
  for (let i = 1; i < cells.length; i++) {
    const along = built.has(edgeKey(cells[i - 1]!, cells[i]!));
    const last = out[out.length - 1];
    if (last && last.along === along) out[out.length - 1] = { along, cells: [...last.cells, cells[i]!] };
    else out.push({ along, cells: [cells[i - 1]!, cells[i]!] });
  }
  return out;
}

/** True when some part of the path runs along a built ground road. */
export const runsAlong = (roads: readonly Road[], cells: readonly Cell[]): boolean => runsOf(roads, cells).some((r) => r.along);

/** The cells from the path's end `at` (next cell `next` along the road) on to the road's node, away from the path. */
function leftover(roads: readonly Road[], at: Cell, next: Cell): Cell[] {
  const r = builtEdges(roads).get(edgeKey(at, next));
  if (!r) return [];
  const i = r.cells.findIndex((c) => sameCell(c, at));
  const towardStart = sameCell(r.cells[i + 1] ?? at, next);
  return towardStart ? r.cells.slice(0, i).reverse() : r.cells.slice(i + 1);
}

/** An overlap that stops a cell short of a node runs on to it: no stub of the old road is left. */
export function snapEnds(roads: readonly Road[], cells: readonly Cell[]): Cell[] {
  if (cells.length < 2) return [...cells];
  const short = (rest: Cell[], from: Cell): boolean => rest.length > 0 && cellsLength([from, ...rest]) < MIN_LEFT;
  const head = leftover(roads, cells[0]!, cells[1]!);
  const tail = leftover(roads, cells[cells.length - 1]!, cells[cells.length - 2]!);
  const before = short(head, cells[0]!) ? [...head].reverse() : [];
  const after = short(tail, cells[cells.length - 1]!) ? tail : [];
  return [...before, ...cells, ...after];
}

/** The network with a node at each of these cells (ground roads cut there; cells on no road are left alone). */
export function cutAt(net: Network, at: readonly Cell[]): Network {
  const inside = (c: Cell): boolean => ground(net.roads).some((r) => r.cells.slice(1, -1).some((x) => sameCell(x, c)));
  const cuts = at.filter(inside);
  if (cuts.length === 0) return net;
  const d = draftOf(net);
  for (const c of cuts) splitAt(d, c);
  return finish(net, d);
}

/** The ground pieces every edge of which is in the along runs. */
export function coveredBy(net: Network, runs: readonly Run[]): Road[] {
  const edges = new Set<string>();
  for (const r of runs) if (r.along) for (let i = 1; i < r.cells.length; i++) edges.add(edgeKey(r.cells[i - 1]!, r.cells[i]!));
  return ground(net.roads).filter((r) => r.cells.every((c, i) => i === 0 || edges.has(edgeKey(r.cells[i - 1]!, c))));
}

/** The road of `before` that a piece of `after` was cut from (the one sharing its first edge). */
export function originOf(before: Network, piece: Road): Road | undefined {
  return builtEdges(before.roads).get(edgeKey(piece.cells[0]!, piece.cells[1]!));
}

/**
 * Joins inside a rebuilt stretch (where it was drawn in strokes, or cut at old junctions since gone) turn into one
 * road where both sides are now alike and dug the same, so a lane drop ahead has the whole stretch to move out in.
 */
export function healJoins(net: Network, at: readonly Cell[]): Network {
  const d = draftOf(net);
  let changed = false;
  for (const c of at) {
    const node = nodeAtCell(d, c);
    if (node === undefined) continue;
    const arms = [...d.roads.values()].filter((r) => r.a === node || r.b === node);
    if (arms.length !== 2 || arms[0]!.works !== arms[1]!.works || arms[0]!.worksEnd !== arms[1]!.worksEnd) continue;
    healNode(d, node);
    changed = changed || !d.nodes.has(node);
  }
  return changed ? finish(net, d) : net;
}

/** Cuts the rebuild did not need (both sides alike and untouched) turn back into one road. */
export function healCuts(net: Network, at: readonly Cell[]): Network {
  const d = draftOf(net);
  let changed = false;
  for (const c of at) {
    const node = nodeAtCell(d, c);
    if (node === undefined) continue;
    const arms = [...d.roads.values()].filter((r) => r.a === node || r.b === node);
    if (arms.length !== 2 || arms.some((r) => r.works > 0)) continue;
    healNode(d, node);
    changed = changed || !d.nodes.has(node);
  }
  return changed ? finish(net, d) : net;
}

/** Cells of wider road a lane that ends needs to merge back before a join (src/sim/nodeBuild.ts dropsLanes: 80 px). */
export const DROP_CELLS = 2;

/**
 * A run along a road rebuilt wider that ends in the middle of the old road (a join where the width changes) and is
 * too short for its ending lanes to merge back: the rebuild is refused (nobody wants an avenue of one block's length).
 */
export function tooShortToMerge(roads: readonly Road[], runs: readonly Run[], lanes: (r: Road) => number, newLanes: number): boolean {
  const edges = builtEdges(roads);
  const mid = (c: Cell): boolean => ground(roads).some((r) => r.cells.slice(1, -1).some((x) => sameCell(x, c)));
  return runs.some((run) => {
    if (!run.along || run.cells.length < 2) return false;
    const under = run.cells.slice(1).map((c, i) => edges.get(edgeKey(run.cells[i]!, c))).filter((r): r is Road => !!r);
    const drop = newLanes - Math.min(...under.map(lanes));
    const joins = [run.cells[0]!, run.cells[run.cells.length - 1]!].some(mid);
    return drop > 0 && joins && cellsLength(run.cells) < DROP_CELLS * drop;
  });
}
