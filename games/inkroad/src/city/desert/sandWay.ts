import { CELL } from '../../sim/constants';
import { pointAt } from '../../sim/geom';
import { closedForWorks, halfWidth } from '../../sim/roadGeom';
import type { Id, Lot, Pt, Road } from '../../sim/types';
import { lotById, type City } from '../state';
import { gateNodes } from '../places';
import { polyLength } from '../geometry';
import { fromGate, groundRoads, sandGrid, searchSand, type RoadSpot } from './sandGround';
import { ARC_LEAST, centreLine, KEEP, keepRight, pullStraight, rounded, sampleLine, SAND_SPEED } from './sandLine';
import type { SandLine, SandState, SandWay } from './sandTypes';
import { bayOf, worksJunctionPt, isBay, outOf, type Stand } from './siteYard';
import { project } from '../../sim/geom';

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
 * The way to a site: found at dawn and kept while the roads stay as they are; a new street or a lost road finds it
 * again, so every trip from then on takes the street (those already on the road keep the way they set off on).
 */
export function wayTo(c: City, site: Id): SandWay | null {
  const st = sandOf(c);
  const day = c.year * 4 + c.season;
  if (st.waysFor !== day || st.waysNet !== netKey(c)) { st.ways = new Map(); st.waysFor = day; st.waysNet = netKey(c); }
  const had = st.ways.get(site);
  if (had === undefined || (had !== null && !stillGood(c, had))) st.ways.set(site, findWay(c, site));
  return st.ways.get(site) ?? null;
}

/** The roads as drivers find them: the network and which of its streets are open (a street's works finishing changes it). */
export const netKey = (c: City): string => `${c.net.version}:${c.net.roads.filter((r) => closedForWorks(r)).map((r) => r.id).join(',')}`;

/** A way's roads still stand and are open, and the site has not been reached by a street since. */
function stillGood(c: City, w: SandWay): boolean {
  const open = (id: Id): boolean => c.net.roads.some((r) => r.id === id && !closedForWorks(r));
  const lot = lotById(c, w.site);
  // The port's way is the highway row's track whatever its own driveway (the works never use the terminal's loop).
  return open(w.arrive.road) && open(w.leave.road) && (w.linked || !lot?.access || lot.look === 'portworks');
}

/**
 * The port works' way: the roads as far east along the highway row as they reach short of the works' junction, then
 * the row's one straight track to the junction. The works' lines lie beside the row, so every works vehicle drives it.
 */
function portWay(c: City, lot: Lot, gate: Id): SandWay | null {
  const e = worksJunctionPt(c);
  if (!e) return null;
  const dist = fromGate(c.net, gate);
  const row = groundRoads(c.net).filter((r) => !closedForWorks(r) && r.cells.every((q) => q.gy * CELL === e.y) && (dist.has(r.a) || dist.has(r.b)));
  for (let x = e.x - CELL; x >= 0; x -= CELL) {
    const p = { x, y: e.y };
    const r = row.find((q) => project(q.line, p).d < 2);
    if (!r) continue;
    const s = project(r.line, p).s, len = polyLength(r.line);
    const dir: 1 | -1 = r.line[r.line.length - 1]!.x > r.line[0]!.x ? 1 : -1;
    const px = Math.min((dist.get(r.a) ?? Infinity) + s, (dist.get(r.b) ?? Infinity) + len - s);
    // Off a road's end the track starts a cell on (room for both lanes to close up), as the sand search found it.
    const x0 = s > len - 2 || s < 2 ? x + CELL : x;
    const sand = Array.from({ length: Math.max(1, Math.round((e.x - x0) / CELL) + 1) }, (_, k) => ({ x: x0 + k * CELL, y: e.y }));
    return wayFrom(c, lot, { road: r, s, dir, px }, sand);
  }
  return null;
}

function findWay(c: City, site: Id): SandWay | null {
  const lot = lotById(c, site);
  const gate = worksGate(c);
  if (!lot || gate === null) return null;
  if (isBay(lot)) return bayWay(c, lot);
  if (lot.look === 'portworks') return portWay(c, lot, gate);
  const grid = sandGrid(c, site);
  const found = searchSand(c.net, grid, fromGate(c.net, gate), lot);
  if (!found) return null;
  const pts = found.cells.map((g) => ({ x: g.gx * CELL, y: g.gy * CELL }));
  // The track's centre, rounded once: each way runs beside it, so the two never meet.
  return wayFrom(c, lot, found.spot, centreLine([...pullStraight(grid, pts), found.into]));
}

/**
 * The way to a works line beside the port's gate: the port's own way (its road, then its one straight track) as far
 * as the line's entry on the track by the gate. A street that reaches past the entry: the road to the entry itself.
 */
function bayWay(c: City, lot: Lot): SandWay | null {
  const b = bayOf(c, lot.id);
  const port = c.lots.find((l) => l.look === 'portworks');
  const p = port ? wayTo(c, port.id) : null;
  if (!b || !p) return null;
  const end = { x: b.entryX, y: b.trackY };
  const west = onTrack(p.sand, b.trackY, end.x - CELL);
  if (west.length > 0 && p.offAt.x < end.x - LEAD) return { ...p, site: lot.id, sand: [...west, end], linked: false };
  const spot = spotAt(c, p.arrive.road, end, p.arrive.dir, p.roadPx);
  if (!spot) return null;
  // Along its own lane to the entry (the way's track is drawn KEEP right of its points): no jog as it turns off.
  const lane = laneAt(spot.road, spot.s, spot.dir).p.y - KEEP;
  return { ...wayFrom(c, lot, spot, [{ x: end.x - CELL / 2, y: lane }, { x: end.x, y: lane }]), linked: false };
}

/** The points of a track's centre line on its straight row west of `before` (not where it bends up to a gate). */
const onTrack = (pts: readonly Pt[], y: number, before: number): Pt[] => pts.filter((q) => q.x < before && Math.abs(q.y - y) < 1.5);

/** A road spot beside a point (its projection on the road), driven in `dir`. */
function spotAt(c: City, road: Id, p: Pt, dir: 1 | -1, px: number): RoadSpot | null {
  const r = c.net.roads.find((x) => x.id === road);
  return r ? { road: r, s: project(r.line, p).s, dir, px } : null;
}

/**
 * The way home from a works line: out of the line's front, up onto the track's westbound side and west along the
 * port's track to the road (it waits there for its gap); where a street runs past the line's front it turns up
 * straight onto the street's lane, waiting at the front for both lanes to be clear (`linked`).
 */
export function bayExit(c: City, site: Id, way: SandWay, stand?: Stand, pickAt?: Pt): { readonly way: SandWay; readonly pts: Pt[] } | null {
  const b = bayOf(c, site);
  const r = c.net.roads.find((x) => x.id === way.leave.road);
  if (!b || !r) return null;
  // A lorry pulls out from its own stand; a bus from the evening's pick-up by the gate (or the line's front).
  const pick = pickAt !== undefined;
  const o = outOf(b, stand, pick), up = (y: number): Pt[] => [pickAt ?? o.from, { x: o.x, y: o.y }, { x: o.x, y }];
  const turnUp = { x: o.x, y: b.trackY };
  const onStreet = project(r.line, turnUp).d < CELL / 3 && (pick || way.onAt.x > o.x - LEAD);
  if (!onStreet) {
    const west = onTrack(way.sand, b.trackY, o.x - CELL).map((q) => ({ x: q.x, y: q.y - KEEP })).reverse();
    return { way, pts: [...up(b.trackY - KEEP), ...west] };
  }
  const outDir: 1 | -1 = way.leave.dir;
  const s = project(r.line, turnUp).s;
  const lane = laneAt(r, s, outDir).p;
  const leave = { road: r.id, s: Math.max(2, Math.min(polyLength(r.line) - 2, s + outDir * PULL_OUT_RUN)), dir: outDir };
  return { way: { ...way, linked: true, leave, onAt: lane }, pts: up(lane.y) };
}

/** Px along its lane from where a vehicle out of a works line turns up onto the street to where it joins the traffic (its arc and a straight run). */
const PULL_OUT_RUN = LEAD * 2;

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
/** Px/s a works vehicle makes on the road from the gate, starts and the lane's end included (measured, about 36). */
const ROAD_PACE = 40;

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
