import type { Cell, Lot, TrackCell } from '../../sim/types';

/**
 * A track as a street to draw (the owner: "You can use it to build streets along that trace"): from the vertex a
 * player starts on, the worn cells followed both ways, then straightened into the game's legal geometry, straight
 * runs and at most one bend, the shape that keeps closest to the track (straight first: the owner wants straight,
 * not bent). Pure: the road tool asks it.
 */
const key = (gx: number, gy: number): string => `${gx},${gy}`;
const NEAR = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** A diagonal leg costs this many cells of being off the track (a bend only where the track needs one). */
const BEND_COST = 0.35;
/** A road vertex this close to the track's end is where the street starts (it joins the road there). */
const JOIN_REACH = 2;

/** The visible track cell at or right beside a vertex. */
export function trackNear(tracks: readonly TrackCell[], at: Cell): TrackCell | null {
  const by = new Map(tracks.map((t) => [key(t.gx, t.gy), t]));
  for (const [dx, dy] of NEAR) { const t = by.get(key(at.gx + dx, at.gy + dy)); if (t) return t; }
  return null;
}

/** Follow worn cells from one, the way its wheels ran (sign 1) or back (-1). */
function walk(by: ReadonlyMap<string, TrackCell>, from: TrackCell, sign: 1 | -1, seen: Set<string>): Cell[] {
  const out: Cell[] = [];
  let cur = from;
  let hx = Math.cos(cur.a) * sign, hy = Math.sin(cur.a) * sign;
  for (;;) {
    let best: TrackCell | null = null, score = 0.3;
    for (const [dx, dy] of NEAR) {
      const t = by.get(key(cur.gx + dx, cur.gy + dy));
      if (!t || seen.has(key(t.gx, t.gy))) continue;
      const d = (dx * hx + dy * hy) / Math.hypot(dx, dy);
      if (d > score) { score = d; best = t; }
    }
    if (!best) return out;
    seen.add(key(best.gx, best.gy));
    out.push({ gx: best.gx, gy: best.gy });
    const len = Math.hypot(best.gx - cur.gx, best.gy - cur.gy);
    hx = (best.gx - cur.gx) / len; hy = (best.gy - cur.gy) / len;
    cur = best;
  }
}

/** The worn cells of the track through `start`, end to end. */
export function traceTrack(tracks: readonly TrackCell[], start: TrackCell): Cell[] {
  const by = new Map(tracks.map((t) => [key(t.gx, t.gy), t]));
  const seen = new Set([key(start.gx, start.gy)]);
  const ahead = walk(by, start, 1, seen);
  const back = walk(by, start, -1, seen);
  return [...back.reverse(), { gx: start.gx, gy: start.gy }, ...ahead];
}

/** Vertices from a to b along a straight or 45 degree run. */
function run(a: Cell, b: Cell): Cell[] {
  const n = Math.max(Math.abs(b.gx - a.gx), Math.abs(b.gy - a.gy));
  return Array.from({ length: n + 1 }, (_, i) => ({ gx: a.gx + Math.sign(b.gx - a.gx) * Math.min(i, Math.abs(b.gx - a.gx)), gy: a.gy + Math.sign(b.gy - a.gy) * Math.min(i, Math.abs(b.gy - a.gy)) }));
}

const join = (legs: readonly Cell[][]): Cell[] => legs.reduce<Cell[]>((out, leg) => [...out, ...(out.length ? leg.slice(1) : leg)], []);

/** Every legal shape from a to b with at most one bend: two straights, or a straight and a diagonal either way. */
function shapes(a: Cell, b: Cell): { cells: Cell[]; bends: number }[] {
  const dx = b.gx - a.gx, dy = b.gy - a.gy;
  if (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) return [{ cells: run(a, b), bends: Math.abs(dx) === Math.abs(dy) && dx !== 0 ? 1 : 0 }];
  const diag = Math.min(Math.abs(dx), Math.abs(dy));
  const d = { gx: a.gx + Math.sign(dx) * diag, gy: a.gy + Math.sign(dy) * diag };
  const e = { gx: b.gx - Math.sign(dx) * diag, gy: b.gy - Math.sign(dy) * diag };
  return [
    { cells: join([run(a, { gx: b.gx, gy: a.gy }), run({ gx: b.gx, gy: a.gy }, b)]), bends: 0 },
    { cells: join([run(a, { gx: a.gx, gy: b.gy }), run({ gx: a.gx, gy: b.gy }, b)]), bends: 0 },
    { cells: join([run(a, d), run(d, b)]), bends: 1 },
    { cells: join([run(a, e), run(e, b)]), bends: 1 },
  ];
}

/** Mean cells from the track to a shape. */
function offTrack(track: readonly Cell[], shape: readonly Cell[]): number {
  return track.reduce((n, t) => n + Math.min(...shape.map((s) => Math.hypot(s.gx - t.gx, s.gy - t.gy))), 0) / Math.max(1, track.length);
}

/** The legal street closest to a track, from (a road vertex beside) its first cell to its last. */
export function straighten(track: readonly Cell[], roadCells: ReadonlySet<string>, free: (c: Cell) => boolean = () => true): Cell[] {
  const first = joinAt(track[0]!, roadCells), last = joinAt(track[track.length - 1]!, roadCells);
  const shaped = shapes(first, last);
  // A shape that runs through a block is no offer while another does not.
  const clear = shaped.filter((s) => s.cells.every(free));
  const all = clear.length > 0 ? clear : shaped;
  return all.reduce((best, s) => (offTrack(track, s.cells) + s.bends * BEND_COST < offTrack(track, best.cells) + best.bends * BEND_COST ? s : best)).cells;
}

/** The nearest road vertex within reach of a track's end, else the end itself. */
function joinAt(c: Cell, roadCells: ReadonlySet<string>): Cell {
  let best = c, d = JOIN_REACH + 0.01;
  for (let dy = -JOIN_REACH; dy <= JOIN_REACH; dy++) for (let dx = -JOIN_REACH; dx <= JOIN_REACH; dx++) {
    const k = Math.hypot(dx, dy);
    if (k < d && roadCells.has(key(c.gx + dx, c.gy + dy))) { d = k; best = { gx: c.gx + dx, gy: c.gy + dy }; }
  }
  return best;
}

/** A vertex no block stands on (the blocks drawn on the map, open or planned), for the shapes offered. */
export const freeOf = (lots: readonly Lot[]) => (c: Cell): boolean =>
  !lots.some((l) => (l.level > 0 || l.opensYear < 99) && l.look !== 'karak' && c.gx >= l.gx && c.gx <= l.gx + l.w && c.gy >= l.gy && c.gy <= l.gy + l.h);

/** The ghost a street drawn from this vertex offers, when it starts on a track (null: no track here). */
export function trackStreet(tracks: readonly TrackCell[] | undefined, at: Cell, roadCells: ReadonlySet<string>, free?: (c: Cell) => boolean): Cell[] | null {
  const t = tracks ? trackNear(tracks, at) : null;
  if (!t) return null;
  const line = traceTrack(tracks!, t);
  if (line.length < 3) return null;
  const cells = straighten(line, roadCells, free);
  return cells.length > 1 ? cells : null;
}
