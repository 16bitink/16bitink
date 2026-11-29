import { CELL } from '../../sim/constants';
import type { Cell, CityView, Command, Lot, Pt, Road } from '../../sim/types';
import { freeOf, trackNear, trackStreet } from '../desert/trackLine';
import { headDisc } from '../../sim/turningHead';
import { headDiscMeetsBox } from '../validateRoadRoom';
import { holdsGround, movable } from '../standing';
import { lotRect } from '../geometry';

/**
 * The bots' streets in a city that grows on the player's streets (Saffron Bay): read from the live city, never from a
 * fixed map. The port road along the works' track first; then, where the chain of needs is short of room (more people
 * coming than homes beside the streets), a side street off a street already built, near the jobs and the homes.
 */
const key = (c: Cell): string => `${c.gx},${c.gy}`;
/** A side street's length, cells: room for blocks on both sides along it. */
const LENGTHS = [8, 6] as const;
/** A new street keeps this many cells from every other road (two rows of blocks and their yards between). */
const SPACING = 5;
/** Cells from the ministry's road a side street keeps its junction. */
const MINISTRY_CLEAR = 4;
/** The chain is short of room when it wants this much more than stands (a share of what it wants). */
const SHORT = 0.08;
/** Side streets quoted at most, nearest first. */
const TRIES = 24;

const portOf = (c: CityView): Lot | undefined => c.lots.find((l) => l.kind === 'port');
const midOf = (l: { readonly gx: number; readonly gy: number; readonly w: number; readonly h: number }): Pt => ({ x: (l.gx + l.w / 2) * CELL, y: (l.gy + l.h / 2) * CELL });

/** The end of the ministry's road nearest the port. */
function highwayEnd(c: CityView, port: Lot): Cell | null {
  const ends = c.roads.filter((r) => r.fixed && !r.flyover).flatMap((r) => [r.cells[0]!, r.cells[r.cells.length - 1]!]);
  const p = midOf(port);
  return [...ends].sort((a, b) => Math.hypot(a.gx * CELL - p.x, a.gy * CELL - p.y) - Math.hypot(b.gx * CELL - p.x, b.gy * CELL - p.y))[0] ?? null;
}

/** The street the works' track offers from the highway to the port (what a player is shown), or null. */
export function portRoadIdea(c: CityView): readonly Cell[] | null {
  const port = portOf(c);
  if (!port || c.portLinked || junctionReached(c) || !c.tracks?.length) return null;
  const end = highwayEnd(c, port);
  if (!end) return null;
  const p = midOf(port);
  const half = { gx: Math.round((p.x / CELL + end.gx) / 2), gy: Math.round((p.y / CELL + end.gy) / 2) };
  const start = trackNear(c.tracks, half);
  if (!start) return null;
  return trackStreet(c.tracks, { gx: start.gx, gy: start.gy }, new Set(c.roads.flatMap((r) => r.cells.map(key))), freeOf(c.lots));
}

/** Does a road reach the works' junction on the highway row (the first street is built)? */
function junctionReached(c: CityView): boolean {
  const j = c.def.growth?.works.junction;
  return !!j && c.roads.some((r) => r.cells.some((q) => q.gx === j[0] && q.gy === j[1]));
}

/**
 * The port's own street (the owner, November 29: the player builds it): straight north from the works' junction
 * towards the terminal's land gate, ending where its turning head keeps clear of the terminal (and every other lot),
 * once the first street reaches the junction and until a street links the port.
 */
export function portStreetIdea(c: CityView): readonly Cell[] | null {
  const w = c.def.growth?.works;
  if (!w || c.portLinked !== false || !junctionReached(c)) return null;
  const from = { gx: w.junction[0], gy: w.junction[1] };
  const end = headRoomEnd(c, from, { gx: w.portGate[0], gy: w.portGate[1] + 1 });
  return end ? [from, end] : null;
}

/** The end nearest `to` on the straight line from `from` whose turning head clears every lot holding its ground (null: none). */
function headRoomEnd(c: CityView, from: Cell, to: Cell): Cell | null {
  const n = Math.max(Math.abs(to.gx - from.gx), Math.abs(to.gy - from.gy));
  const dx = Math.sign(to.gx - from.gx), dy = Math.sign(to.gy - from.gy);
  const lots = c.lots.filter((l) => holdsGround(l, c.year) && !movable(l)).map(lotRect);
  for (let k = n; k >= 1; k--) {
    const end = { gx: from.gx + dx * k, gy: from.gy + dy * k };
    const head = headDisc({ x: end.gx * CELL, y: end.gy * CELL }, Math.atan2(dy, dx));
    if (!lots.some((b) => headDiscMeetsBox(b, head))) return end;
  }
  return null;
}

/** Is the chain asking for more than stands (homes, shops or offices)? */
export function shortOfRoom(c: CityView): boolean {
  const ch = c.chain;
  if (!ch) return false;
  const short = (want: number, have: number): boolean => want - have > Math.max(1, want * SHORT);
  return short(ch.homes, ch.homesNow) || short(ch.shops, ch.shopsNow) || short(ch.offices, ch.officesNow);
}

/** Where the city wants to grow: the jobs (the port, offices) and the homes, together. */
function anchorOf(c: CityView): Pt | null {
  const pick = c.lots.filter((l) => l.level > 0 && (l.kind === 'port' || l.kind === 'office' || l.kind === 'home' || l.kind === 'market'));
  if (pick.length === 0) return null;
  const ms = pick.map(midOf);
  return { x: ms.reduce((n, m) => n + m.x, 0) / ms.length, y: ms.reduce((n, m) => n + m.y, 0) / ms.length };
}

/** Is this column (axis 0) or row (axis 1) one of the grid's street lines? */
function onLine(c: CityView, v: number, axis: 0 | 1): boolean {
  const g = c.def.growth?.grid;
  if (!g) return true;
  return (((v - g.origin[axis]) % g.streets) + g.streets) % g.streets === 0;
}

/** Road cells near which a new street may not run (all but its own start). */
function crowded(c: CityView, cells: readonly Cell[], from: Cell): boolean {
  const near = (a: Cell, b: Cell): boolean => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy)) < SPACING;
  const own = new Set(c.roads.flatMap((r) => r.cells.map(key)));
  return cells.slice(1).some((x) => own.has(key(x)) || c.roads.some((r) => r.cells.some((y) => !near(y, from) && near(x, y))));
}

/** The straight vertices of a road a side street may leave from. */
function startsOf(r: Road, ministry: readonly Cell[]): Cell[] {
  // Never off the ministry road's end, where its lanes drop into the street: a junction there takes the merge's room.
  const nearMinistry = (x: Cell): boolean => ministry.some((m) => Math.max(Math.abs(m.gx - x.gx), Math.abs(m.gy - x.gy)) < MINISTRY_CLEAR);
  return r.cells.filter((x) => !nearMinistry(x));
}

/** Side streets the city could take: off every street of the player's, square to the grid, quotable, uncrowded. */
export function growthIdeas(c: CityView): readonly (readonly Cell[])[] {
  const at = anchorOf(c);
  if (!at) return [];
  const mine = c.roads.filter((r) => !r.fixed && !r.flyover && !r.bridge && r.level === 0);
  const free = freeOf(c.lots);
  const open = (x: Cell): boolean => '.h'.includes(c.def.map[x.gy]?.[x.gx] ?? '~');
  const out: { cells: Cell[]; d: number }[] = [];
  const ministry = c.roads.filter((r) => r.fixed).flatMap((r) => r.cells);
  for (const r of mine) for (const s of startsOf(r, ministry)) for (const len of LENGTHS) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    // On the city's grid: a side street leaves on a grid line, square to the port (a regular city can form).
    if (!onLine(c, dx === 0 ? s.gx : s.gy, dx === 0 ? 0 : 1)) continue;
    const cells = Array.from({ length: len + 1 }, (_, k) => ({ gx: s.gx + dx * k, gy: s.gy + dy * k }));
    if (!cells.slice(1).every((x) => open(x) && free(x)) || crowded(c, cells, s)) continue;
    const m = cells[Math.floor(len / 2)]!;
    out.push({ cells: [cells[0]!, cells[len]!], d: Math.hypot(m.gx * CELL - at.x, m.gy * CELL - at.y) });
  }
  return out.sort((a, b) => a.d - b.d).map((x) => x.cells);
}

/** Side streets kept clear ahead with the reserve brush (as a player plans a grid): the nearest few, apart. */
const AHEAD = 4;
const APART = 6;

/** Paint the next side streets' land as road reserve, so the blocks that rise along a street leave room for them. */
export function reserveAhead(c: CityView): number {
  if (!c.tools.includes('reserve')) return 0;
  const kept: (readonly Cell[])[] = [];
  for (const cells of growthIdeas(c)) {
    if (kept.length >= AHEAD) break;
    const a = cells[0]!;
    if (kept.some((k) => Math.hypot(k[0]!.gx - a.gx, k[0]!.gy - a.gy) < APART)) continue;
    kept.push(cells);
  }
  const paint = kept.flatMap((cells) => {
    const [a, b] = [cells[0]!, cells[cells.length - 1]!];
    const n = Math.max(Math.abs(b.gx - a.gx), Math.abs(b.gy - a.gy));
    return Array.from({ length: n }, (_, k) => ({ gx: a.gx + Math.sign(b.gx - a.gx) * (k + 1), gy: a.gy + Math.sign(b.gy - a.gy) * (k + 1) }));
  });
  return paint.length > 0 && c.apply({ t: 'reserve', cells: paint, on: true }).ok ? kept.length : 0;
}

/** Build the port road, then (when the chain is short of room) up to `n` side streets, keeping `reserve` coins. */
export function growStreets(c: CityView, n: number, reserve: number): number {
  // The first street, then the port's own street: each as soon as the purse allows it.
  const road = portRoadIdea(c) ?? portStreetIdea(c);
  if (road) {
    const cmd: Command = { t: 'road', cells: road, type: 'street', over: true };
    const q = c.quote(cmd);
    if (q.ok && q.cost <= c.money && c.apply(cmd).ok) { reserveAhead(c); return 1; }
    return 0;
  }
  if (!c.portLinked || !shortOfRoom(c)) return 0;
  let done = 0;
  for (const cells of growthIdeas(c).slice(0, TRIES)) {
    if (done >= n) break;
    const cmd: Command = { t: 'road', cells, type: 'street', over: true };
    const q = c.quote(cmd);
    if (q.ok && q.cost <= c.money - reserve && c.apply(cmd).ok) done += 1;
  }
  if (done > 0) reserveAhead(c);
  return done;
}
