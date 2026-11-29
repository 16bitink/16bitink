import { CELL } from '../../sim/constants';
import { pointAt } from '../../sim/geom';
import { closedForWorks, halfWidth } from '../../sim/roadGeom';
import type { Id, Lot, Pt, Road } from '../../sim/types';
import { lotById, type City } from '../state';
import { gateNodes } from '../places';
import { polyLength } from '../geometry';
import { fromGate, sandGrid, searchSand, type RoadSpot } from './sandGround';
import { ARC_LEAST, centreLine, KEEP, keepRight, pullStraight, rounded, sampleLine, SAND_SPEED } from './sandLine';
import type { SandLine, SandState, SandWay } from './sandTypes';

/**
 * How the works' vehicles reach a site from the highway gate: the road as far as it helps, then the sand. Found
 * once per network (and site), the way every driver would take it.
 */
/** Px a car drives on in its lane after it turns on (room to straighten up), and before it turns off. */
export const LEAD = 30;
export const LEAD_IN = 24;
/** Px from a road's end within which a car drives straight off it (a dead end) rather than turning off its side. */
const END_ROOM = CELL * 1.5;
/** Px before the gate's line a vehicle leaves its lane to turn square into a site on its street. */
const LINKED_LEAD = 40;
/** Px of sand under which a site counts as on its street: its vehicles turn in at its gate like at any driveway. */
const LINKED_SAND = CELL * 2.5;

export const sandOf = (c: City): SandState => (c.sand ??= {
  movers: [], coming: new Map(), plan: [], next: 0, nextId: 1, ways: new Map(), waysFor: -1, workers: 0, vehicles: 0,
});

/** The works' gate node (the highway from the capital), or null while it has no road. */
export function worksGate(c: City): Id | null {
  const id = c.def.growth?.gate;
  return id ? gateNodes(c).get(id) ?? null : null;
}

/**
 * The way to a site: found at dawn and kept all day while its roads are there and open (drivers keep to the track
 * they know, and two ways never cross mid-day); a new street that reaches the site, or a lost road, finds it again.
 */
export function wayTo(c: City, site: Id): SandWay | null {
  const st = sandOf(c);
  const day = c.year * 4 + c.season;
  if (st.waysFor !== day) { st.ways = new Map(); st.waysFor = day; }
  const had = st.ways.get(site);
  if (had === undefined || (had !== null && !stillGood(c, had))) st.ways.set(site, findWay(c, site));
  return st.ways.get(site) ?? null;
}

/** A way's roads still stand and are open, and the site has not been reached by a street since. */
function stillGood(c: City, w: SandWay): boolean {
  const open = (id: Id): boolean => c.net.roads.some((r) => r.id === id && !closedForWorks(r));
  const lot = lotById(c, w.site);
  return open(w.arrive.road) && open(w.leave.road) && (w.linked || !lot?.access);
}

function findWay(c: City, site: Id): SandWay | null {
  const lot = lotById(c, site);
  const gate = worksGate(c);
  if (!lot || gate === null) return null;
  const grid = sandGrid(c, site);
  const found = searchSand(c.net, grid, fromGate(c.net, gate), lot);
  if (!found) return null;
  const via = lot.look === 'worksyard' ? viaPortGate(c, lot, gate) : null;
  const direct = found.cells.map((g) => ({ x: g.gx * CELL, y: g.gy * CELL }));
  // The works yard is reached past the port's gate (its buses drop their crews there) unless a street reaches it.
  const viaPort = via && wayLength([...direct, found.into]) > LINKED_SAND ? via : null;
  const pts = viaPort?.pts ?? direct;
  const spot = viaPort?.spot ?? found.spot;
  // The track's centre, rounded once: each way runs beside it, so the two never meet.
  const sand = centreLine([...(viaPort ? viaPort.pts : pullStraight(grid, pts)), found.into]);
  return wayFrom(c, lot, spot, sand);
}

/** Px of a polyline. */
const wayLength = (pts: readonly Pt[]): number => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y), 0);

/**
 * The way to the port's works yard: the port's own way to its gate (the lorries' one straight track), then along the
 * gate's row to above the yard's gate and square down into it (it never wanders off over open sand).
 */
function viaPortGate(c: City, yard: Lot, gate: Id): { readonly pts: Pt[]; readonly spot: RoadSpot } | null {
  const port = c.lots.find((l) => l.look === 'portworks');
  if (!port) return null;
  const found = searchSand(c.net, sandGrid(c, port.id), fromGate(c.net, gate), port);
  if (!found) return null;
  const ring = found.cells[found.cells.length - 1]!;
  const gx = yard.gx + Math.round(yard.w / 2);
  const tail = [{ x: gx * CELL, y: ring.gy * CELL }, { x: gx * CELL, y: (yard.gy - 1) * CELL }];
  // Straight where the port's sand allows (its one track), then square: along the gate's row and down to the yard.
  return { pts: [...pullStraight(sandGrid(c, port.id), found.cells.map((g) => ({ x: g.gx * CELL, y: g.gy * CELL }))), ...tail], spot: found.spot };
}

/** A point on a road's line pushed sideways into the lane of a direction (its kerb lane). */
export function laneAt(r: Road, s: number, dir: 1 | -1): { p: Pt; t: Pt } {
  const q = pointAt(r.line, s);
  const t = { x: Math.cos(q.heading) * dir, y: Math.sin(q.heading) * dir };
  const off = Math.max(3, halfWidth(r) - 6);
  return { p: { x: q.x - t.y * off, y: q.y + t.x * off }, t };
}

/** Where cars turn off and on: on the road beside the sand's first vertex (straight off the end at a dead end). */
function wayFrom(c: City, lot: Lot, spot: RoadSpot, sand: readonly Pt[]): SandWay {
  const r = spot.road;
  const len = polyLength(r.line);
  const atEnd = spot.s > len - END_ROOM ? len : spot.s < END_ROOM ? 0 : null;
  const s = atEnd ?? spot.s;
  const inDir = atEnd === null ? spot.dir : atEnd === len ? 1 : -1;
  const outDir: 1 | -1 = atEnd === null ? (spot.dir === 1 ? -1 : 1) : (inDir === 1 ? -1 : 1);
  const clampS = (v: number): number => Math.max(2, Math.min(len - 2, v));
  const linked = sand.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - sand[i]!.x, p.y - sand[i]!.y), 0) < LINKED_SAND;
  // Off its street into a gate it turns square, so it leaves its lane a little further back (room for the arc), where
  // the road has that much before the turn (a car arriving off its road's start would never arrive).
  const roomBack = inDir === 1 ? s : len - s;
  const arriveS = clampS(s - inDir * (linked && roomBack - LINKED_LEAD > END_ROOM / 4 ? LINKED_LEAD : LEAD_IN));
  const leaveS = clampS(s + outDir * LEAD);
  const off = laneAt(r, clampS(s), inDir).p, on = laneAt(r, clampS(s), outDir).p;
  return {
    site: lot.id, sand, linked, offAt: off, onAt: on, roadPx: spot.px,
    arrive: { road: r.id, s: arriveS, dir: inDir }, leave: { road: r.id, s: leaveS, dir: outDir },
  };
}

/** Seconds from the gate to the site's gate: the road at about a highway's pace, then the sand. */
export function travelSeconds(w: SandWay): number {
  const sand = w.sand.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - w.sand[i]!.x, p.y - w.sand[i]!.y), 0);
  return w.roadPx / ROAD_PACE + (sand + 2 * LEAD) / SAND_SPEED;
}
const ROAD_PACE = 90;

/** The line in: from where the car stands in its lane, along it to the turn, over the sand to the site's gate. */
export function lineIn(w: SandWay, from: { x: number; y: number; a: number }): SandLine {
  const square = w.linked ? squareIn(w, from) : null;
  if (square) return square;
  const ahead = { x: from.x + Math.cos(from.a) * AHEAD, y: from.y + Math.sin(from.a) * AHEAD };
  const sand = keepRight(w.sand, KEEP);
  const line = sampleLine(rounded([{ x: from.x, y: from.y }, ahead, ...onwardOnly({ ...ahead, a: from.a }, [w.offAt, ...sand])], true));
  // It sets off with the heading it was drawn with in the lane (no turn on the spot where it leaves the traffic).
  line.hs[0] = from.a + Math.round((line.hs[0]! - from.a) / (2 * Math.PI)) * 2 * Math.PI;
  return line;
}

/**
 * Off its street into a site's gate: along its lane to where it meets the gate's way, one square turn, and straight in
 * (it reaches the gate heading in, as the yard's loop starts); null when the lane does not cross the gate's way ahead.
 */
function squareIn(w: SandWay, from: { x: number; y: number; a: number }): SandLine | null {
  const sand = keepRight(w.sand, KEEP);
  const end = sand[sand.length - 1]!, before = sand[sand.length - 2]!;
  const d = { x: end.x - before.x, y: end.y - before.y };
  const h = { x: Math.cos(from.a), y: Math.sin(from.a) };
  const cross = h.x * d.y - h.y * d.x;
  if (Math.abs(cross) < 0.3 * Math.hypot(d.x, d.y)) return null;
  const t = ((end.x - from.x) * d.y - (end.y - from.y) * d.x) / cross;
  if (t < ARC_LEAST) return null;
  const line = sampleLine(rounded([{ x: from.x, y: from.y }, { x: from.x + h.x * t, y: from.y + h.y * t }, end], true));
  line.hs[0] = from.a + Math.round((line.hs[0]! - from.a) / (2 * Math.PI)) * 2 * Math.PI;
  return line;
}

/** A car never turns back to a point beside or behind it as it sets off: those are dropped from the line's start. */
function onwardOnly(from: { x: number; y: number; a: number }, pts: readonly Pt[]): Pt[] {
  const hx = Math.cos(from.a), hy = Math.sin(from.a);
  let i = 0;
  while (i < pts.length - 1 && (pts[i]!.x - from.x) * hx + (pts[i]!.y - from.y) * hy < ONWARD) i++;
  return pts.slice(i);
}
/** Px a point must lie ahead of a car setting off to be driven to. */
const ONWARD = 16;
/** Px a car turning off drives on along its lane first (room for its first turn's arc). */
const AHEAD = 24;

/** The line out: from the site's gate over the sand to the road, onto the lane, and along it to where it joins. */
export function lineOut(w: SandWay, to: { x: number; y: number; a: number }): SandLine {
  const sand = keepRight([...w.sand].reverse(), KEEP);
  const before = { x: to.x - Math.cos(to.a) * 8, y: to.y - Math.sin(to.a) * 8 };
  return sampleLine(rounded([...sand, w.onAt, before, { x: to.x, y: to.y }]));
}
