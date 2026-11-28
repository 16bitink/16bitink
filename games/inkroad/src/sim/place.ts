/** Putting cars on the road: driveways, gates, breakdowns. */
import { hash01 } from './rng';
import { plan } from './motion';
import { DRIVEWAY, IDM } from './tune';
import { gapAcross } from './crossing';
import { project } from './geom';
import { standIn, startTurn, sweepBehind, TURN_GAP } from './turning';
import { paramsOfKind } from './drawn';

/** A pull-out from the kerb is a forward S this many driveway lengths long: its bend stays near R_MIN, never a sideways hop. */
const PULL_OUT_STRETCH = 2;
import { pose } from './motion';
import { speedAhead } from './path';
import { capAhead } from './trackCaps';
import { LANE_T, POSE_ZERO, poseAt, type Track } from './track';
import { laneS, type LinkRt } from './world';
import { closedForWorks } from './roadGeom';
import { runsWith, startLinks } from './routes';
import { LONG_GATE_ROAD } from './nodeBuild';
import { lineLength } from './geom';
import type { Sim } from './sim';
import type { Access } from './trafficTypes';

const ENTRY_SPEED = 14;
const DRIVER_SPEED = 0.08;
const DRIVER_GAP = 0.18;
const MERGE_TIME = 0.75;

/** Is there space at s for a car of half-length h moving at v? */
export function spaceAt(sim: Sim, t: Track, s: number, h: number, v: number, mergeSpeed = 0, own = false): boolean {
  const c = sim.cars;
  for (let q = t.head; q >= 0; q = c.behind[q]!) {
    const d = c.s[q]! - s;
    // A car ahead turning round sweeps behind its point (its lag): the gap is to the sweep.
    const gap = Math.abs(d) - c.half[q]! - h - (d >= 0 ? Math.max(0, c.lag[q]!) : 0);
    // A car set down standing beside a car that stands for good (a row of double-parked cars), or where its own
    // stand-in stood (the queue behind it stopped for that body), needs only not to touch it (round 10: rows that never got out).
    if (v <= 0 && (own || c.state[q]! >= 2) && gap >= -0.5) continue;
    if (d >= 0 ? gap < IDM.standGap + mergeSpeed * mergeSpeed / (2 * IDM.brake) : gap < IDM.standGap + Math.max(0, c.v[q]! - v) * MERGE_TIME) return false;
  }
  return t.kind !== LANE_T || clearPastEnd(sim, t, s, h);
}

/** A car setting off where its lifted stand-in stood (any lane of the link: a double-parked car in an inner lane) starts in that lane. */
function ownLaneFirst(sim: Sim, l: LinkRt, from: Access, h: number, lanes: Track[]): Track[] {
  if ('gate' in from) return lanes;
  const s = laneS(l, from.s);
  const own = l.lanes.find((t) => inLiftedPlace(sim, t, s, h));
  return own ? [own, ...lanes.filter((t) => t !== own)] : lanes;
}

/** Is (t, s) where a stand-in lifted this step stood (its car sets off from there)? */
function inLiftedPlace(sim: Sim, t: Track, s: number, h: number): boolean {
  for (const l of sim.lifted.values()) if (l.t === t && Math.abs(l.s - s) < h) return true;
  return false;
}

/** No car just past the lane's end (on a turn out of it) has its back within reach of a car standing at s. */
function clearPastEnd(sim: Sim, t: Track, s: number, h: number): boolean {
  const c = sim.cars;
  const left = t.len - s - h;
  if (left > 40) return true;
  for (const o of sim.world.links[t.link]?.opts ?? []) {
    const n = o.conn[t.lane];
    if (!n || n.kind === LANE_T) continue;
    for (let q = n.tail; q >= 0; q = c.ahead[q]!) if (left + c.s[q]! - c.body[q]! < IDM.standGap) return false;
  }
  return true;
}

export function setDest(sim: Sim, i: number, to: Access): void {
  const c = sim.cars;
  if ('gate' in to) { c.destNode[i] = to.gate; c.destRoad[i] = -1; c.destS[i] = 0; c.destDir[i] = 0; c.destLead[i] = 0; c.destOff[i] = 0; c.destLeft[i] = 0; }
  else { c.destRoad[i] = to.road; c.destNode[i] = -1; c.destS[i] = to.s; c.destDir[i] = to.dir ?? 0; c.destLead[i] = to.lead ?? 0; c.destOff[i] = to.offRoad ? 1 : 0; c.destLeft[i] = to.left ? 1 : 0; }
}

/** Does the destination still exist? */
export function exists(sim: Sim, a: Access): boolean {
  return 'gate' in a ? sim.world.nodeById.has(a.gate) : sim.world.roadById.has(a.road);
}

/** Does it exist, and is it not on a road under works? */
export function openAt(sim: Sim, a: Access): boolean {
  if ('gate' in a) return sim.world.nodeById.has(a.gate);
  const r = sim.world.roadById.get(a.road);
  return r !== undefined && !closedForWorks(r);
}

/** Best link to set off on, or null when there is no way there. */
export function firstLink(sim: Sim, from: Access, to: Access, value: number, kind: number): LinkRt | null {
  const destRoad = 'road' in to ? to.road : -1, destNode = 'gate' in to ? to.gate : -1;
  const key = sim.routes.keyFor(destRoad, destNode, value, kind, 'road' in to ? to.dir : 0);
  let best: LinkRt | null = null, bestCost = 1e6;
  for (const { l, part } of startLinks(sim.world, from)) {
    let cost = 1e6;
    if ('road' in to && 'road' in from && l.road.id === to.road && runsWith(l, to.dir) && laneS(l, to.s) >= laneS(l, from.s) + 2) cost = 0;
    // A road that runs straight to the gate it is going to: no junction to choose a way at, just the road.
    else if ('gate' in to && l.link.to === to.gate) cost = l.time * (1 - part);
    else for (const o of l.opts) cost = Math.min(cost, l.time * (1 - part) + o.delay + sim.routes.costFrom(key, value, o.to));
    if (cost < bestCost) { best = l; bestCost = cost; }
  }
  return best;
}

/** Without its way (`dir`) when that way cannot be reached from `from` (no way round): the road either way, as before. */
export function reachableTo(sim: Sim, from: Access, to: Access, value: number, kind: number): { from: Access; to: Access } {
  const directed = ('road' in from && !!from.dir) || ('road' in to && !!to.dir);
  if (!directed || firstLink(sim, from, to, value, kind)) return { from, to };
  const loose = (a: Access): Access => ('road' in a && a.dir ? { road: a.road, s: a.s } : a);
  return { from: loose(from), to: loose(to) };
}

/** Can a car on link `l` still get to `to` the way it asks? */
export function reachableFrom(sim: Sim, l: LinkRt | undefined, to: Access, value: number, kind: number): boolean {
  if (!l || !('road' in to) || !to.dir) return true;
  if (l.road.id === to.road && runsWith(l, to.dir)) return true;
  const key = sim.routes.keyFor(to.road, -1, value, kind, to.dir);
  return l.opts.some((o) => sim.routes.costFrom(key, value, o.to) < 1e5);
}

/** Candidate lanes for an entry: kerb lane at driveways; any lane at gates, emptiest first. */
function entryLanes(sim: Sim, l: LinkRt, gate: boolean, bus: boolean): Track[] {
  if (!gate) return [l.lanes[bus ? l.lanes.length - 1 : l.carLanes - 1]!];
  const c = sim.cars;
  const open = l.lanes.slice(0, bus ? l.lanes.length : l.carLanes);
  const room = (t: Track): number => (t.tail < 0 ? t.len + 100 : c.s[t.tail]! - c.half[t.tail]!);
  return open.map((t) => ({ t, r: room(t) })).sort((p, q) => q.r - p.r || p.t.lane - q.t.lane).map((e) => e.t);
}

const laneDistance = (track: Track, lo: number, hi: number): number => Math.max(0, lo - track.lane, track.lane - hi);

/**
 * Put car i (already taken) on link l. False = no space now. `still`: it pulls out of a space and stands
 * in the lane first, so it needs a gap a standing car can take (no upstream car close at its speed).
 */
export function place(sim: Sim, i: number, l: LinkRt, from: Access, still = false, driver = sim.cars.uid[i]!, mergeSpeed = 0): boolean {
  const c = sim.cars;
  const gate = 'gate' in from;
  const lanes = ownLaneFirst(sim, l, from, c.half[i]!, entryLanes(sim, l, gate, c.bus[i] === 1));
  // A driver arriving from outside town already knows which way they need at the first junction (a gate's lane is
  // too short to change lanes on: in the wrong lane it would stand at the line for ever).
  if (gate && lanes.length > 1) {
    const key = sim.routes.keyFor(c.destRoad[i]!, c.destNode[i]!, c.value[i]!, c.kind[i]!, c.destDir[i]);
    const turn = sim.routes.choose(key, c.value[i]!, l, c.uid[i]!);
    if (turn) lanes.sort((a, b) => laneDistance(a, turn.lo, turn.hi) - laneDistance(b, turn.lo, turn.hi));
    // On a long gate highway whose lanes drop before it narrows (nodeBuild.ts dropsLanes), a lane that ends is never entered.
    const onward = turn && lineLength(l.road.line) >= LONG_GATE_ROAD ? lanes.filter((t) => turn.conn[t.lane]) : lanes;
    if (onward.length > 0 && onward.length < lanes.length) lanes.splice(0, lanes.length, ...onward);
  }
  for (const t of lanes) {
    const s = gate ? c.half[i]! : laneS(l, from.s);
    const v = gate ? t.vmax * 0.8 * sim.speed : still ? 0 : ENTRY_SPEED;
    const q = t.tail;
    // A car entering at a gate behind a queue could have stopped for it: no faster than it can brake to its tail.
    const startV = gate && q >= 0 ? Math.min(v, Math.sqrt(c.v[q]! ** 2 + 2 * IDM.brake * 0.6 * Math.max(0, c.s[q]! - c.body[q]! - s - c.half[i]! - IDM.standGap))) : v;
    // A car setting off from where its own stand-in stood takes that place as it is: the cars coming were held behind it.
    const own = !gate && inLiftedPlace(sim, t, s, c.half[i]!);
    if (!gate && !own && t.incoming > 0 && s - c.half[i]! < t.incoming && (q < 0 || c.s[q]! > s)) continue;
    // At a gate: room between the drawn bodies (longer than the sim's lengths).
    if (gate ? q >= 0 && c.s[q]! - c.body[q]! - s - c.body[i]! < IDM.standGap + startV * 0.25 : !spaceAt(sim, t, s, c.half[i]!, own ? 0 : v, mergeSpeed, own)) continue;
    // A short gate lane: the drawn body of whoever just turned out of it may still reach back over its end.
    if (!clearPastEnd(sim, t, s, c.body[i]!)) continue;
    c.insert(i, t, s);
    c.v[i] = still ? 0 : startV;
    if (!gate && !still) fromKerb(sim, i, t, s);
    drivers(sim, i, driver);
    plan(sim, i, l);
    // Never faster than it could brake for the curves ahead or the line at the lane's end (it enters the map at a speed it could have had).
    c.v[i] = Math.min(c.v[i]!, speedAhead(sim, i, c.v[i]!), capAhead(t, s, IDM.brake * 0.6), Math.sqrt(2 * IDM.brake * 0.6 * Math.max(0, t.len - s)));
    pose(sim, i);
    return true;
  }
  return false;
}

/** Where a car leaving a space at `from` would stand in its kerb lane on link l (heading along the lane). */
export function entryPose(l: LinkRt, from: Access, bus: boolean): { x: number; y: number; a: number } {
  const t = l.lanes[bus ? l.lanes.length - 1 : l.carLanes - 1]!;
  poseAt(t, 'road' in from ? laneS(l, from.s) : t.len / 2, POSE_ZERO);
  return { x: POSE_ZERO.x, y: POSE_ZERO.y, a: POSE_ZERO.h };
}

/** The car comes out of the driveway: drawn beside the lane and sliding in. */
function fromKerb(sim: Sim, i: number, t: Track, s: number): void {
  const c = sim.cars;
  poseAt(t, s, POSE_ZERO);
  c.slideFrom(i, POSE_ZERO.x - Math.sin(POSE_ZERO.h) * DRIVEWAY.slide, POSE_ZERO.y + Math.cos(POSE_ZERO.h) * DRIVEWAY.slide, DRIVEWAY.length * PULL_OUT_STRETCH);
}

/** No two drivers are the same. */
function drivers(sim: Sim, i: number, driver: number): void {
  const c = sim.cars;
  c.vf[i]! *= 1 + DRIVER_SPEED * (hash01(driver, 1) - 0.5) * 2;
  c.hw[i] = 1 + DRIVER_GAP * (hash01(driver, 2) - 0.5) * 2;
}

/**
 * Turn round onto the other side of the same road: a played turn (src/sim/turning.ts) from where the car is drawn to
 * the lane back, after the road is clear both ways; the lane it leaves is held by a stand-in while the body sweeps it.
 * False = no other side, no space there, or no turn fits.
 */
export function turnBack(sim: Sim, i: number): boolean {
  const c = sim.cars;
  const t = c.track[i]!;
  const l = sim.world.links[t.link]!;
  const other = sim.world.links.find((q) => q.road.id === l.road.id && q.i !== l.i);
  if (!other) return false;
  const to = other.lanes[c.bus[i] ? other.lanes.length - 1 : other.carLanes - 1]!;
  const s = to.len * (1 - c.s[i]! / t.len);
  if (!spaceAt(sim, to, s, c.half[i]!, 0)) return false;
  const at = { road: l.road.id, s: project(l.road.line, { x: c.x[i]!, y: c.y[i]! }).s };
  const wait = Math.max(gapAcross(sim, at, c.heading[i]!, TURN_GAP), gapAcross(sim, at, c.heading[i]! + Math.PI, TURN_GAP));
  const sOld = c.s[i]!;
  const r = startTurn(sim, i, to, Math.max(c.half[i]!, s - 8), wait);
  if (!r || !spaceAt(sim, to, r.s, c.half[i]!, 0)) { c.play[i] = null; sim.sweeps.drop(-c.uid[i]!); return false; }
  c.unlink(i);
  c.insert(i, to, r.s);
  c.forget(i);
  c.v[i] = 0;
  c.playGoal[i] = -1;
  const p = paramsOfKind(c.kind[i]!);
  standIn(sim, t, sOld, wait + r.played.seconds, c.kind[i]!, sweepBehind(r.played, 0, t, sOld, p.len, p.wid, c.body[i]!));
  plan(sim, i, other);
  return true;
}

/** Stand a broken-down or double-parked car near `at`; shifts a little to find space. */
export function standAt(sim: Sim, i: number, at: Access): boolean {
  const c = sim.cars;
  const links = startLinks(sim.world, at);
  for (const shift of [0, 12, -12, 24, -24, 36, -36, 54, -54]) {
    for (const { l } of links) {
      const t = l.lanes[l.carLanes - 1]!;
      const base = 'gate' in at ? t.len * 0.5 : laneS(l, at.s);
      const s = base + shift;
      if (s < c.half[i]! || s > t.len - c.half[i]! || !spaceAt(sim, t, s, c.half[i]!, 0)) continue;
      c.insert(i, t, s);
      c.link[i] = l.i;
      pose(sim, i);
      return true;
    }
  }
  return false;
}

export const onLane = (t: Track | null): t is Track => t !== null && t.kind === LANE_T;
