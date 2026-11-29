import { CELL } from '../../sim/constants';
import { project } from '../../sim/geom';
import { closedForWorks, halfWidth } from '../../sim/roadGeom';
import type { Network } from '../../sim/trafficTypes';
import type { Id, Lot, Pt, Road } from '../../sim/types';
import { polyLength } from '../geometry';
import { solidAt, type SolidWorld } from '../../sim/solid';
import { KEEP } from './sandLine';
import { holdsGround } from '../standing';
import type { City } from '../state';

/**
 * Where a vehicle can drive off the road: open ground only (no water, beach, rocks, lots, car parks or a road's
 * paving), found as the cheapest way from a road to a site, where a pixel of road costs less than a pixel of sand.
 */
/** A px of road against a px of sand: the road is cheaper ground. */
const ROAD_COST = 0.35;
/** A vertex this close to a road's paving is beside it: a car may leave the road for it. */
const BESIDE = CELL * 1.3;
/** Px of clear sand a vertex keeps from a road's paving to be driveable. */
const PAVING_PAD = 6;
const DIAG = Math.SQRT2;
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, DIAG], [1, -1, DIAG], [-1, 1, DIAG], [-1, -1, DIAG]] as const;

export interface SandGrid { readonly w: number; readonly h: number; readonly open: Uint8Array }

export const groundRoads = (net: Network): readonly Road[] => net.roads.filter((r) => !r.flyover && r.level === 0);

/** Px from a track's centre to the far side of a bus on either way: its way's offset and the bus's half width. */
const WAY_PAD = KEEP + 5;

/** The solid world of a trip over the sand: the map's terrain and the lots and car parks it may not cross. */
const solidWorld = (terrain: SolidWorld['terrain'], blocks: readonly Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>[]): SolidWorld =>
  ({ terrain, blocks: blocks.map((b) => ({ x: b.gx * CELL, y: b.gy * CELL, w: b.w * CELL, h: b.h * CELL })) });

/** Every vertex a car may drive over the sand on, for a trip to `site` (its own lot is the goal, not a wall). */
export function sandGrid(c: City, site: Id): SandGrid {
  const { width: w, height: h, terrain } = c.net;
  const open = new Uint8Array(w * h);
  const walls = c.lots.filter((l) => l.id !== site && (holdsGround(l, c.year) || l.level > 0));
  const roads = groundRoads(c.net);
  const world = solidWorld(terrain, [...walls, ...c.parks]);
  for (let gy = 0; gy < h; gy++) {
    for (let gx = 0; gx < w; gx++) {
      if (terrain[gy]?.[gx] !== '.') continue;
      const p = { x: gx * CELL, y: gy * CELL };
      // Clear of water and rock by both ways and a bus's half width (the solid world's one query), and of every lot.
      if (solidAt(world, p, WAY_PAD) !== null || solidAt(world, p) === 'lot') continue;
      if (roads.some((r) => project(r.line, p).d < halfWidth(r) + PAVING_PAD)) continue;
      open[gy * w + gx] = 1;
    }
  }
  return { w, h, open };
}

/** Px of road from a gate to each node, the way a car may drive (one-ways honoured). */
export function fromGate(net: Network, gate: Id): ReadonlyMap<Id, number> {
  const d = new Map<Id, number>([[gate, 0]]);
  const done = new Set<Id>();
  const roads = groundRoads(net).filter((r) => !closedForWorks(r));
  for (;;) {
    let cur: Id | null = null;
    for (const [n, v] of d) if (!done.has(n) && (cur === null || v < d.get(cur)!)) cur = n;
    if (cur === null) return d;
    done.add(cur);
    for (const r of roads) {
      const next = r.a === cur && (!r.oneWay || r.dir !== -1) ? r.b : r.b === cur && (!r.oneWay || r.dir === -1) ? r.a : null;
      if (next === null) continue;
      const v = d.get(cur)! + polyLength(r.line);
      if (v < (d.get(next) ?? Infinity)) d.set(next, v);
    }
  }
}

/** A road point and the way a car from the gate arrives there (1 = along the road's line). */
export interface RoadSpot { readonly road: Road; readonly s: number; readonly dir: 1 | -1; readonly px: number }

/** The cheapest road point beside a vertex for a car from the gate, or null. */
export function roadBeside(net: Network, gateDist: ReadonlyMap<Id, number>, p: Pt): RoadSpot | null {
  let best: RoadSpot | null = null;
  for (const r of groundRoads(net)) {
    if (closedForWorks(r)) continue;
    const q = project(r.line, p);
    if (q.d > halfWidth(r) + BESIDE) continue;
    const len = polyLength(r.line);
    const viaA = (gateDist.get(r.a) ?? Infinity) + q.s;
    const viaB = (gateDist.get(r.b) ?? Infinity) + len - q.s;
    const fwd = r.oneWay ? (r.dir === -1 ? Infinity : viaA) : viaA;
    const back = r.oneWay ? (r.dir === -1 ? viaB : Infinity) : viaB;
    const px = Math.min(fwd, back);
    if (Number.isFinite(px) && (!best || px < best.px)) best = { road: r, s: q.s, dir: fwd <= back ? 1 : -1, px };
  }
  return best;
}

/** Vertices just outside a lot's block, where its gate may be: cars drive from here into it. */
export function siteRing(l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>): { gx: number; gy: number; into: Pt }[] {
  const out: { gx: number; gy: number; into: Pt }[] = [];
  const mid = (gx: number, gy: number, dx: number, dy: number) => ({ gx, gy, into: { x: (gx + dx) * CELL, y: (gy + dy) * CELL } });
  for (let gx = l.gx + 1; gx < l.gx + l.w; gx++) out.push(mid(gx, l.gy + l.h + 1, 0, -1), mid(gx, l.gy - 1, 0, 1));
  for (let gy = l.gy + 1; gy < l.gy + l.h; gy++) out.push(mid(l.gx - 1, gy, 1, 0), mid(l.gx + l.w + 1, gy, -1, 0));
  return out;
}

/**
 * Where a works site's gate may be, the way's end: the middle of each side (its yard's loop is drawn about it), the
 * port's in the middle of its south fence (its picture's gate).
 */
export function gateRing(l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h' | 'look'> & Partial<Pick<Lot, 'kind'>>): { gx: number; gy: number; into: Pt }[] {
  const mx = l.gx + Math.round(l.w / 2), my = l.gy + Math.round(l.h / 2);
  const ring = siteRing(l);
  const mid = ring.filter((g) => (g.gx === mx && (g.gy === l.gy + l.h + 1 || g.gy === l.gy - 1)) || (g.gy === my && (g.gx === l.gx - 1 || g.gx === l.gx + l.w + 1)));
  const south = mid.filter((g) => g.gy === l.gy + l.h + 1);
  // The works yard's gate faces the port road, north.
  if (l.look === 'worksyard') return mid.filter((g) => g.gy === l.gy - 1);
  // The port's land gate is the middle of its south edge, built or open (its quay is on the sea).
  return l.look === 'portworks' || l.kind === 'port' ? south : mid.length ? mid : ring;
}

export interface SandSearch { readonly spot: RoadSpot; readonly cells: readonly { gx: number; gy: number }[]; readonly into: Pt }

/** A small binary heap of vertex indices by cost. */
class Heap {
  private readonly items: number[] = [];
  constructor(private readonly cost: Float64Array) {}
  get size(): number { return this.items.length; }
  push(i: number): void {
    const a = this.items; a.push(i);
    for (let k = a.length - 1; k > 0;) { const p = (k - 1) >> 1; if (this.cost[a[p]!]! <= this.cost[a[k]!]!) break; [a[p], a[k]] = [a[k]!, a[p]!]; k = p; }
  }
  pop(): number {
    const a = this.items; const top = a[0]!; const last = a.pop()!;
    if (a.length === 0) return top;
    a[0] = last;
    for (let k = 0; ;) {
      const l = 2 * k + 1, r = l + 1; let m = k;
      if (l < a.length && this.cost[a[l]!]! < this.cost[a[m]!]!) m = l;
      if (r < a.length && this.cost[a[r]!]! < this.cost[a[m]!]!) m = r;
      if (m === k) break;
      [a[m], a[k]] = [a[k]!, a[m]!]; k = m;
    }
    return top;
  }
}

/** From the site's gate outward over the sand until the cheapest road point for a car from the gate is found. */
export function searchSand(net: Network, grid: SandGrid, gateDist: ReadonlyMap<Id, number>, lot: Lot): SandSearch | null {
  const { w, h, open } = grid;
  const cost = new Float64Array(w * h).fill(Infinity);
  const prev = new Int32Array(w * h).fill(-1);
  const into = new Map<number, Pt>();
  const heap = new Heap(cost);
  for (const g of gateRing(lot)) {
    const i = g.gy * w + g.gx;
    if (g.gx < 0 || g.gy < 0 || g.gx >= w || g.gy >= h || !open[i] || cost[i] === 0) continue;
    cost[i] = 0; into.set(i, g.into); heap.push(i);
  }
  let best: { total: number; at: number; spot: RoadSpot } | null = null;
  while (heap.size > 0) {
    const i = heap.pop();
    if (best && cost[i]! >= best.total) break;
    const gx = i % w, gy = (i - gx) / w;
    const spot = roadBeside(net, gateDist, { x: gx * CELL, y: gy * CELL });
    const total = spot ? cost[i]! + spot.px * ROAD_COST : Infinity;
    if (spot && (!best || total < best.total)) best = { total, at: i, spot };
    for (const [dx, dy, k] of STEPS) relax(grid, cost, prev, heap, i, gx + dx, gy + dy, k * CELL, dx !== 0 && dy !== 0 ? [gx + dx, gy, gx, gy + dy] : null);
  }
  if (!best) return null;
  const cells: { gx: number; gy: number }[] = [];
  let k = best.at;
  for (; prev[k]! >= 0; k = prev[k]!) cells.push({ gx: k % w, gy: Math.floor(k / w) });
  cells.push({ gx: k % w, gy: Math.floor(k / w) });
  return { spot: best.spot, cells, into: into.get(k) ?? { x: (k % w) * CELL, y: Math.floor(k / w) * CELL } };
}

/** One step of the search; a diagonal needs both cells beside it open (no cutting a lot's corner). */
function relax(g: SandGrid, cost: Float64Array, prev: Int32Array, heap: Heap, from: number, gx: number, gy: number, d: number, side: readonly number[] | null): void {
  if (gx < 0 || gy < 0 || gx >= g.w || gy >= g.h) return;
  const j = gy * g.w + gx;
  if (!g.open[j]) return;
  if (side && (!g.open[side[1]! * g.w + side[0]!] || !g.open[side[3]! * g.w + side[2]!])) return;
  const v = cost[from]! + d;
  if (v >= cost[j]!) return;
  cost[j] = v; prev[j] = from; heap.push(j);
}

/** Is the straight line between two points over open sand all the way (sampled)? */
export function sandClear(g: SandGrid, a: Pt, b: Pt): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 4)));
  for (let k = 0; k <= n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n, y = a.y + ((b.y - a.y) * k) / n;
    for (const [gx, gy] of [[Math.floor(x / CELL), Math.floor(y / CELL)], [Math.ceil(x / CELL), Math.ceil(y / CELL)], [Math.floor(x / CELL), Math.ceil(y / CELL)], [Math.ceil(x / CELL), Math.floor(y / CELL)]] as const) {
      if (Math.hypot(gx * CELL - x, gy * CELL - y) > CELL * 0.75) continue;
      if (gx < 0 || gy < 0 || gx >= g.w || gy >= g.h || !g.open[gy * g.w + gx]) return false;
    }
  }
  return true;
}
