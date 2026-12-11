import type { Layout } from './layout';
import { isSolidTile, T } from './rooms/legend';

/**
 * The bots' map of where Flint can stand and how he gets between spots: walk, fall off a
 * ledge, jump (single up to 3 tiles, double up to 6), climb a ladder, drop through a platform.
 * Node = the tile Flint's feet are in (y*w + x).
 */
export type EdgeKind = 'walk' | 'fall' | 'jump' | 'jump2' | 'climb' | 'drop';
export interface Edge {
  readonly to: number;
  readonly kind: EdgeKind;
  readonly cost: number;
}

export interface Nav {
  readonly w: number;
  readonly h: number;
  readonly edges: ReadonlyMap<number, readonly Edge[]>;
}

const JUMP_DX = 4;
const SINGLE_DY = 3;
const DOUBLE_DY = 6;

export function buildNav(w: number, h: number, tiles: Uint8Array): Nav {
  const t = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? T.SOLID : tiles[y * w + x]!);
  const open = (x: number, y: number): boolean => !isSolidTile(t(x, y));
  const ladder = (x: number, y: number): boolean => t(x, y) === T.LADDER;
  const platform = (x: number, y: number): boolean => t(x, y) === T.ONEWAY || (ladder(x, y) && !ladder(x, y - 1));
  const stand = (x: number, y: number): boolean =>
    open(x, y) && open(x, y - 1) && t(x, y) !== T.SPIKES && (isSolidTile(t(x, y + 1)) || platform(x, y + 1));
  const node = (x: number, y: number): boolean => stand(x, y) || (ladder(x, y) && open(x, y - 1));
  const edges = new Map<number, Edge[]>();
  const add = (from: number, to: number, kind: EdgeKind, cost: number): void => {
    const list = edges.get(from) ?? [];
    list.push({ to, kind, cost });
    edges.set(from, list);
  };
  const landBelow = (x: number, y: number, skip: number): number => {
    for (let yy = y + skip; yy < Math.min(h, y + 40); yy++) {
      if (!open(x, yy)) return -1;
      if (node(x, yy)) return yy;
    }
    return -1;
  };
  const colClear = (x: number, y0: number, y1: number): boolean => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) if (!open(x, y)) return false;
    return true;
  };
  const rowClear = (y: number, x0: number, x1: number): boolean => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (!open(x, y) || !open(x, y - 1)) return false;
    return true;
  };
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!node(x, y)) continue;
      const id = y * w + x;
      const standing = stand(x, y);
      for (const dx of [-1, 1]) {
        if (node(x + dx, y) && (standing || stand(x + dx, y))) add(id, id + dx, 'walk', 1);
        else if (standing && open(x + dx, y) && open(x + dx, y - 1)) {
          const ly = landBelow(x + dx, y, 1);
          if (ly > 0) add(id, ly * w + x + dx, 'fall', 1 + (ly - y) * 0.3);
        }
      }
      if (ladder(x, y) || ladder(x, y + 1)) {
        if (ladder(x, y + 1) && node(x, y + 1)) add(id, id + w, 'climb', 1);
        if (ladder(x, y) && node(x, y - 1)) add(id, id - w, 'climb', 1);
      }
      if (standing && t(x, y + 1) === T.ONEWAY) {
        const ly = landBelow(x, y, 2);
        if (ly > 0) add(id, ly * w + x, 'drop', 2 + (ly - y) * 0.3);
      }
      if (!standing) continue;
      for (let dy = -DOUBLE_DY; dy <= DOUBLE_DY; dy++) {
        for (let dx = -JUMP_DX; dx <= JUMP_DX; dx++) {
          if ((dy <= 0 && Math.abs(dx) < 2) || (dy > 0 && dx === 0 && dy < 2)) continue;
          const tx = x + dx;
          const ty = y - dy;
          if (!stand(tx, ty)) continue;
          const apex = Math.min(y, ty) - (dy > 0 ? 1 : 2);
          if (!colClear(x, y - 1, apex - 1) || !rowClear(apex, x, tx) || !colClear(tx, apex - 1, ty)) continue;
          if (dy <= 0 && Math.abs(dx) <= 1) continue;
          add(id, ty * w + tx, dy > SINGLE_DY ? 'jump2' : 'jump', 3 + Math.abs(dx) + Math.max(0, dy));
        }
      }
    }
  }
  return { w, h, edges };
}

/** The nav node for a body's feet (or the nearest node in a small box around them). */
export function nodeNear(nav: Nav, tx: number, ty: number): number {
  for (let r = 0; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const id = (ty + dy) * nav.w + tx + dx;
        if (nav.edges.has(id)) return id;
      }
    }
  }
  return -1;
}

/** Cheapest route between two nodes (Dijkstra), as the list of edges taken. */
export function findPath(nav: Nav, from: number, to: number): Edge[] | null {
  if (from === to) return [];
  const dist = new Map<number, number>([[from, 0]]);
  const prev = new Map<number, [number, Edge]>();
  const heap: [number, number][] = [[0, from]];
  while (heap.length) {
    const [d, n] = popMin(heap);
    if (n === to) break;
    if (d > (dist.get(n) ?? Infinity)) continue;
    for (const e of nav.edges.get(n) ?? []) {
      const nd = d + e.cost;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, [n, e]);
        pushHeap(heap, [nd, e.to]);
      }
    }
  }
  if (!prev.has(to)) return null;
  const out: Edge[] = [];
  for (let n = to; n !== from; ) {
    const [p, e] = prev.get(n)!;
    out.push(e);
    n = p;
  }
  return out.reverse();
}

function pushHeap(h: [number, number][], v: [number, number]): void {
  h.push(v);
  let i = h.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p]![0] <= h[i]![0]) break;
    [h[p], h[i]] = [h[i]!, h[p]!];
    i = p;
  }
}

function popMin(h: [number, number][]): [number, number] {
  const top = h[0]!;
  const last = h.pop()!;
  if (h.length > 0) {
    h[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < h.length && h[l]![0] < h[m]![0]) m = l;
      if (r < h.length && h[r]![0] < h[m]![0]) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i]!, h[m]!];
      i = m;
    }
  }
  return top;
}

/** Rooms reachable from a tile, there and back (every room must lead back to the boss). */
export function reachableFrom(nav: Nav, l: Layout, tx: number, ty: number): Set<number> {
  const start = nodeNear(nav, tx, ty);
  const fwd = spread(nav.edges, start);
  const back = new Map<number, Edge[]>();
  for (const [from, list] of nav.edges) for (const e of list) back.set(e.to, [...(back.get(e.to) ?? []), { ...e, to: from }]);
  const bossRoom = l.path[l.path.length - 2] ?? 0;
  const bossNode = [...fwd].find((n) => l.roomAt[n] === bossRoom);
  const toBoss = bossNode === undefined ? new Set<number>() : spread(back, bossNode);
  const rooms = new Set<number>();
  for (const n of fwd) if (toBoss.has(n) && l.roomAt[n]! >= 0) rooms.add(l.roomAt[n]!);
  return rooms;
}

function spread(edges: ReadonlyMap<number, readonly Edge[]>, start: number): Set<number> {
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    for (const e of edges.get(stack.pop()!) ?? []) {
      if (!seen.has(e.to)) {
        seen.add(e.to);
        stack.push(e.to);
      }
    }
  }
  return seen;
}
