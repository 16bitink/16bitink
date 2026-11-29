import { CELL } from '../sim/constants';
import { roadAt } from '../sim/netQuery';
import type { Access, Arrival } from '../sim/trafficTypes';
import type { Leg, Place, Spot, Standing, Tour } from './day';
import { distPt } from './geometry';
import { completeTrip, drive, finish, newLeg, stayThere, standHere } from './legs';
import { arrivalSlot, shoulderFrom, standingAccess } from './manoeuvre';
import { STOPS } from './tune';
import { accessExists } from './net';
import { doubleSpot } from './fines';
import { accessOf, accessPoint, pointOf } from './places';
import { scoreLost } from './score';
import { freeSlots, roadSlots, sAlong, sideHeading } from './slots';
import { pointAt } from '../sim/geom';
import { halfWidth, laneOffset, lanesPerLink } from '../sim/roadGeom';
import { R_MIN } from '../sim/kinematics';
import { DRIVEWAY } from '../sim/tune';
import { KERB_OUT } from './movePlan';
import type { Road } from '../sim/types';
import { polyLength } from './geometry';
import { bodyAt, sizeOf } from '../sim/vehicleSize';
import { MOTION_SWITCHES } from '../sim/switches';
import { legKind } from './vehicleKinds';
import type { City } from './state';
import type { Choice } from './modes';

/**
 * Cars that have no space of their own at a place never drive into its building (only multi-storey and underground
 * car parks are entered). A taxi stops at the kerb in front of the gate and drives off to the nearest map gate; a
 * taxi called for a ride home comes from that gate first. A car that gives up in a jam pulls onto the shoulder.
 */

/** Seconds a taxi stands at the kerb to let its rider out, or to take one in. */
export const TAXI_DROP = 3;
export const TAXI_PICK = 4;
/** Seconds a car that gave up stands in the lane before it edges onto the shoulder. */
const GAVE_UP_HOLD = 3;

const TAXI: Choice = { mode: 'taxi', minutes: 0, seconds: 0, coins: 0, spot: null, lines: [] };

/** The open map gate nearest a point (a taxi's base), or null. With a heading, only gates ahead of it count when there are any. */
export function nearestGate(c: City, at: { readonly x: number; readonly y: number }, a?: number, usable: (gate: Access) => boolean = () => true): Place | null {
  let best: Place | null = null;
  let d = Infinity;
  const ahead = (j: { readonly x: number; readonly y: number }): boolean => a === undefined || (j.x - at.x) * Math.cos(a) + (j.y - at.y) * Math.sin(a) > 0;
  const open = c.net.junctions.filter((j) => j.gate && accessExists(c.net, { gate: j.id }) && usable({ gate: j.id }));
  const pool = open.some(ahead) ? open.filter(ahead) : open;
  for (const j of pool) {
    const e = distPt({ x: j.x, y: j.y }, at);
    if (e < d) { d = e; best = { gate: j.id }; }
  }
  return best;
}

/** A trip nobody makes for themselves (a taxi to or from its base): it is not judged, paid or remembered. */
export const emptyTour = (from: Place, to: Place, like: Tour): Tour => ({
  id: -1, from, to, purpose: 'through', leave: 0, until: null, stay: 0, owns: false, value: like.value, seed: like.seed, deadhead: true,
});

const kerbOf = (c: City, p: Place): Extract<Access, { road: number }> | null => {
  const a = accessOf(c, p);
  return a && 'road' in a && accessExists(c.net, a) ? a : null;
};

/** Px past a driveway's middle a taxi stops in its lane: its body and a little more (a body turning in keeps clear of it). */
const PAST_DRIVEWAY = sizeOf('taxi').len + 8;

/**
 * Where a taxi heading for a place stops: just past the block's driveway along its lane, never across it (round 2 of the
 * port street: a car turning in waited 17 s for a taxi standing on the driveway it was crossing to), unless past it
 * either way lies a junction's mouth (it stops by the driveway then, as before). A gate: the gate.
 */
export function taxiTo(c: City, p: Place): Access | null {
  const a = kerbOf(c, p);
  if (!a) return accessOf(c, p);
  const road = c.net.roads.find((r) => r.id === a.road);
  // Its lane ends a junction's clearance short of the road's end, and keeps that much clear again before the line.
  const room = PAST_DRIVEWAY + 2 * ROAD_END + sizeOf('taxi').len / 2;
  return road && a.s >= room && a.s <= polyLength(road.line) - room ? { ...a, lead: -PAST_DRIVEWAY } : a;
}

/** After `hold` seconds where it stands, a car with nobody to wait for drives off by road to the nearest gate. */
export function sendAway(c: City, e: Standing, like: Tour, hold: number): void {
  const from = standingAccess(c, e);
  // A car stopped on the road drives on the way it faces (to the nearest gate ahead), never turning round in the street.
  const gate = nearestGate(c, accessPoint(c, from), facingOf(c, e), (to) => c.traffic.estimate(from, to, like.value).reachable);
  if (!gate) return;
  const away = newLeg(c, emptyTour(gate, gate, like), true, TAXI);
  c.day.stays.push({ leg: away, until: c.clock + hold + 1, spot: null, from, parked: e });
}

/** Cars standing in the lane or on the shoulder that nobody will drive (a taxi whose rider gave up): off they go. */
export function sendStraysAway(c: City, like: Tour): void {
  const going = new Set([...c.day.stays.map((s) => s.parked), ...c.day.waiting.map((l) => l.leaving)]);
  for (const s of c.day.spots.values()) {
    if (s.kind !== 'double') continue;
    for (const e of s.cars) if (e.household === undefined && !going.has(e)) sendAway(c, e, like, 0);
  }
}

/** A taxi at a lot: it stops at the kerb in front of the gate, its rider gets out (or in), and it drives on. */
export function taxiArrive(c: City, leg: Leg, a: Arrival): void {
  completeTrip(c, leg, a);
  const road = kerbOf(c, leg.target);
  const rider = leg.then;
  const hold = rider ? TAXI_PICK : TAXI_DROP;
  const e = road ? standHere(c, leg, a, doubleSpot(c, road.road), false, road.s) : null;
  // A taxi pulls to the kerb (where the sim draws it stopping): it stands there, never back out into the lane.
  stopOnRoad(c, e, c.traffic.poseOf(a.uid), true);
  finish(c, leg, a.uid, e, hold, road ?? undefined);
  if (rider) {
    // Their ride starts at the kerb: the taxi's way there is the taxi's, as when taxis came out of the door.
    const ride: Leg = { ...rider, start: c.clock, leaving: e };
    drive(c, ride, e ? standingAccess(c, e) : road ?? accessOf(c, leg.target), taxiTo(c, rider.target));
    return;
  }
  if (leg.out) stayThere(c, leg, null, accessOf(c, leg.target));
  // A taxi with nobody to take drives off too, deadheading or not: to the nearest gate (never standing in the lane for good).
  if (e) sendAway(c, e, leg.tour, hold);
}

/** A taxi brings its rider in through a gate, or drives from a gate to a local pickup first. */
export function callTaxi(c: City, rider: Leg): boolean {
  const at = rider.out ? rider.tour.from : rider.tour.to;
  if (rider.tour.deadhead) return false;
  if ('gate' in at) {
    drive(c, rider, accessOf(c, at), taxiTo(c, rider.target));
    return true;
  }
  const kerb = kerbOf(c, at);
  if (!kerb) return false;
  const gate = nearestGate(c, pointOf(c, at), undefined, (from) => c.traffic.estimate(from, kerb, rider.tour.value).reachable);
  if (!gate) return false;
  const pick = newLeg(c, emptyTour(gate, at, rider.tour), true, TAXI);
  pick.then = rider;
  drive(c, pick, accessOf(c, gate), taxiTo(c, at));
  return true;
}

/** A car that gave up in a jam pulls over where it is: stopped in the lane a moment, then on the shoulder. Null: no road here. */
export function pullOver(c: City, leg: Leg, a: Arrival): { readonly e: Standing; readonly road: Access } | null {
  const road = roadAt(c.net, { gx: a.at.x / CELL, gy: a.at.y / CELL });
  if (!road) return null;
  const at: Access = { road: road.id, s: sAlong(road, a.at) };
  const e = standHere(c, leg, a, doubleSpot(c, road.id), false, at.s);
  if (!e) return null;
  const pose = c.traffic.poseOf(a.uid);
  // It stood in the lane: onto the shoulder ahead of it with a forward S.
  stopOnRoad(c, e, pose ?? { x: a.at.x, y: a.at.y, a: a.a ?? 0 }, true);
  finish(c, leg, a.uid, e, GAVE_UP_HOLD, at);
  // The traffic may have let the car go already: it is shown stopping where it was last drawn all the same.
  if (!pose) shoulderFrom(c, e, { x: a.at.x, y: a.at.y, a: a.a ?? 0 }, GAVE_UP_HOLD);
  return { e, road: at };
}

/** A taxi sent to fetch somebody gave up: they never got their ride. */
export function riderLost(c: City, leg: Leg, at: { readonly x: number; readonly y: number }): void {
  const rider = leg.then;
  if (!rider || rider.done) return;
  rider.done = true;
  const ch = rider.tour.chain;
  if (ch) ch.now = ch.stops.length + 1;
  scoreLost(c, rider, at, 'gaveUp');
}

/** A school run stops at the gate for a moment: no space is looked for, none is taken. */
export const isDropOff = (leg: Leg): boolean => {
  const stop = leg.out ? leg.tour.chain?.stops[leg.tour.stop ?? -1] : undefined;
  return !!stop && (stop.kind === 'school' || stop.kind === 'nursery') && stop.stay <= STOPS.drop;
};

export function dropOff(c: City, leg: Leg, a: Arrival): void {
  completeTrip(c, leg, a);
  const kind = legKind(c, leg);
  const room = (s: Spot | null | undefined): Spot | null => (s && freeSlots(c, s, leg, kind).length > 0 ? s : null);
  const place = room('lot' in leg.target ? c.day.spots.get(`lot:${leg.target.lot}`) : null) ?? room(leg.spot);
  // Every bay taken: the car stops in the lane by the gate for the drop, like a taxi.
  if (!place && stopInLane(c, leg, a)) return;
  leg.parked = standHere(c, leg, a, place, false, undefined, place ? arrivalSlot(c, leg, place, c.traffic.poseOf(a.uid)) : undefined);
  finish(c, leg, a.uid, leg.parked);
  stayThere(c, leg, place, place ? null : accessOf(c, leg.target));
}

/** A drop-off with no bay free: it stands in the lane where it stopped, then edges onto the shoulder. */
function stopInLane(c: City, leg: Leg, a: Arrival): boolean {
  const over = pullOver(c, leg, a);
  if (!over) return false;
  leg.parked = over.e;
  stayThere(c, leg, over.e.spot, null);
  return true;
}


/**
 * A car stopped on the road (double): it stands where it really is. In the lane (`shoulder` false: double parking, a
 * pump queue) it is the middle of its outer lane; on the shoulder (a taxi at the kerb, a driver who gave up) the line
 * the sim draws a car arriving at, or leaving, the kerb (DRIVEWAY.slide outside the lane). When the car is drawn
 * elsewhere across the road, its place is a forward S ahead of it, never beside it (no sideways step, no reversing).
 */
export function stopOnRoad(c: City, e: Standing | null, pose: { readonly x: number; readonly y: number; readonly a: number } | null, shoulder: boolean): void {
  const road = e && e.s !== undefined ? c.net.roads.find((r) => r.id === e.spot.id) : undefined;
  if (!e || !road || !pose || e.s === undefined) return;
  const side = sideHeading(road, e.s, pose.a);
  const p = pointAt(road.line, e.s);
  const here = (pose.x - p.x) * -Math.sin(p.heading) + (pose.y - p.y) * Math.cos(p.heading);
  const lane = road.oneWay ? laneOffset(road, side > 0 ? lanesPerLink(road) - 1 : 0) : side * laneOffset(road, lanesPerLink(road) - 1);
  // The shoulder is the paved edge at most (the owner, phase B: a car stops in its lane, a little toward the kerb at
  // most; parked cars stand in the kerb's band beyond it).
  const edge = Math.max(0, halfWidth(road) - Math.abs(lane) - sizeOf(e.kind).wid / 2 - EDGE_GAP);
  // A taxi or a driver pulling over where the kerb is free pulls right in to the kerb, out of the lane (a forward S);
  // otherwise (double parking, a full kerb) it stops in its lane hugging the parked row (the paved edge), straight.
  const kerbLat = halfWidth(road) + KERB_OUT;
  const inKerb = shoulder && !road.oneWay && (road.kerb || road.type === 'street') && kerbFree(c, road, side, sAlong(road, pose), sizeOf(e.kind).len) && clearAhead(c, pose, sizeOf(e.kind).len);
  // Hugging the edge takes a short S forward: with a car standing just ahead (a queue, a breakdown) it stops where it is.
  const hug = clearAhead(c, pose, sizeOf(e.kind).len) ? lane + side * Math.min(DRIVEWAY.slide, edge) : here;
  const lat = inKerb ? side * kerbLat : hug;
  const d = Math.abs(lat - here);
  const run = d < SAME_LINE ? 0 : 2 * R_MIN * Math.sin(d >= 2 * R_MIN ? Math.PI / 2 : Math.acos(1 - d / (2 * R_MIN))) + S_ROOM;
  // From where it really is (not the stand-in's spacing), and never onto a car already standing on that line ahead.
  const room = sizeOf(e.kind).len + S_ROOM;
  // Never in a junction's mouth: a car that stopped just past one (a gate's spawn lane, a corner) rolls on clear of it.
  const len = polyLength(road.line);
  const clear = ROAD_END + sizeOf(e.kind).len / 2;
  // Clear of the mouth first, then of the cars standing on that line (round 10: two double-parked cars set down on
  // top of each other at a mouth could never drive off).
  const at = clearOfStanding(e, clearOfMouthBehind(sAlong(road, pose) + side * run, side, len, clear), side, lat, room);
  // No room for the S before the junction's corner ahead: it stands where it stopped (the S would end on the junction).
  const room2 = side > 0 ? at <= len - ROAD_END : at >= ROAD_END;
  const latNow = room2 ? lat : here;
  const s = clearOfStanding(e, offJunction(c, road, room2 ? at : clearOfMouthBehind(sAlong(road, pose), side, len, clear), side, latNow, e.kind), side, latNow, room);
  // Pushed on past the cars standing there into the junction's mouth ahead (round 11: a row of taxis ended in the box):
  // it comes to rest where it stopped instead, in its own place in the queue.
  const ok = stopClear(c, road, s, side, latNow, e.kind, clear);
  e.s = ok ? s : sAlong(road, pose);
  e.side = side;
  e.lat = ok ? latNow : here;
  e.shoulder = shoulder;
  e.spot.ver += 1;
}

/** Px a stop is moved at a time, and most moves, to get it off a junction's way. */
const OFF_STEP = 4, OFF_STEPS = 16;

/**
 * Nobody stands on a junction, a ring or an exit (round 10: a car double-parked on a roundabout's exit locked the
 * ring): a stop whose body would be on any junction track's way moves along its road, towards the middle, until clear.
 */
function offJunction(c: City, road: Road, at: number, side: number, lat: number, kind: Standing['kind']): number {
  const len = polyLength(road.line);
  const toward = at < len / 2 ? 1 : -1;
  // Only a real junction at that end (three arms or more, or a ring): a dead end's turning room is the street's own.
  const end = c.net.junctions.find((j) => j.id === (toward > 0 ? road.a : road.b));
  if (!end || (end.arms.length < 3 && end.control !== 'roundabout')) return at;
  for (let k = 0; k <= OFF_STEPS; k++) {
    const s = at + toward * k * OFF_STEP;
    if (toward > 0 ? s > len / 2 : s < len / 2) break;
    const p = pointAt(road.line, s);
    const x = p.x - Math.sin(p.heading) * lat, y = p.y + Math.cos(p.heading) * lat;
    if (!c.traffic.onTurnPath?.(bodyAt(kind, x, y, p.heading + (side < 0 ? Math.PI : 0)))) return s;
  }
  return at;
}

/** A real junction (three arms or more, or a ring) at the end of `road` a car going `side` drives towards. */
function junctionAhead(c: City, road: Road, side: number): boolean {
  const end = c.net.junctions.find((j) => j.id === (side > 0 ? road.b : road.a));
  return !!end && (end.arms.length >= 3 || end.control === 'roundabout');
}

/** A stop at s is out of the junction's mouth ahead and off every junction track (a dead end's room is the street's own). */
function stopClear(c: City, road: Road, s: number, side: number, lat: number, kind: Standing['kind'], clear: number): boolean {
  const len = polyLength(road.line);
  if (!junctionAhead(c, road, side)) return true;
  if (side > 0 ? s > len - clear : s < clear) return false;
  const p = pointAt(road.line, s);
  const x = p.x - Math.sin(p.heading) * lat, y = p.y + Math.cos(p.heading) * lat;
  return !c.traffic.onTurnPath?.(bodyAt(kind, x, y, p.heading + (side < 0 ? Math.PI : 0)));
}

/** Passes at most over the cars standing on a line (each pass moves past one). */
const CLEAR_PASSES = 8;

/** Px along the road where car e stands clear of every car already stopped on its line: moved on ahead past each it would touch. */
function clearOfStanding(e: Standing, at: number, side: number, lat: number, room: number): number {
  for (let pass = 0; pass < CLEAR_PASSES; pass++) {
    const o = e.spot.cars.find((x) => x !== e && x.s !== undefined && x.lat !== undefined && x.side === side && Math.abs(x.lat - lat) <= SAME_LANE && Math.abs(x.s - at) < (room + sizeOf(x.kind).len) / 2);
    if (!o) return at;
    at = o.s! + side * (room + sizeOf(o.kind).len) / 2;
  }
  return at;
}

/** Px along the road clear of the junction mouth behind a car going `side` (the mouth ahead is left to the caller). */
const clearOfMouthBehind = (at: number, side: number, len: number, clear: number): number =>
  side > 0 ? Math.max(at, Math.min(clear, len / 2)) : Math.min(at, Math.max(len - clear, len / 2));

/** Is the kerb on `side` free of standing cars along `len` px ahead of s (and a little behind)? */
function kerbFree(c: City, road: Road, side: number, s: number, len: number): boolean {
  for (const spot of c.day.spots.values()) {
    if ((spot.kind !== 'kerb' && spot.kind !== 'street' && spot.kind !== 'double') || spot.id !== road.id) continue;
    for (const o of spot.cars) {
      const os = o.s ?? (spot.kind !== 'double' ? roadSlots(c, spot)[o.slot]?.s : undefined);
      const oside = o.side ?? (spot.kind !== 'double' ? roadSlots(c, spot)[o.slot]?.side : undefined);
      if (os === undefined || oside !== side || (spot.kind === 'double' && !o.shoulder)) continue;
      if (Math.abs(os - (s + side * KERB_REACH)) < len + KERB_REACH) return false;
    }
  }
  return true;
}
/** No car on the road in the stretch ahead its forward S to the kerb sweeps (a car stuck in a queue stays in its lane). */
function clearAhead(c: City, pose: { readonly x: number; readonly y: number; readonly a: number }, len: number): boolean {
  const t = c.traffic.cars;
  for (let i = 0; i < t.count; i++) {
    if (t.alive[i] !== 1) continue;
    const dx = t.x[i]! - pose.x, dy = t.y[i]! - pose.y;
    const along = dx * Math.cos(pose.a) + dy * Math.sin(pose.a), lat = -dx * Math.sin(pose.a) + dy * Math.cos(pose.a);
    if (along > 1 && along < KERB_REACH + len && Math.abs(lat) < 6) return false;
  }
  return true;
}

/** Px ahead of where it stops that a car pulling in to the kerb uses (its forward S). */
const KERB_REACH = 30;

/** Px a car on the shoulder keeps from the paved edge. */
const EDGE_GAP = 0.3;
/** Px sideways under which a car already stands on its line; px of room past a forward S. */
const SAME_LINE = 0.5;
const S_ROOM = 2;
/** Px sideways within which two stopped cars share a line. */
const SAME_LANE = 6;
/** Px from a road's end a stopped car keeps clear (the renderer's JUNCTION_CLEAR). */
const ROAD_END = 36;

/** The heading of a car standing on the road (its side of the road line), if it stands on one. */
function facingOf(c: City, e: Standing): number | undefined {
  const road = e.spot.kind === 'double' && e.s !== undefined && e.side !== undefined && e.lat !== undefined ? c.net.roads.find((r) => r.id === e.spot.id) : undefined;
  return road && e.s !== undefined ? pointAt(road.line, e.s).heading + (e.side! < 0 ? Math.PI : 0) : undefined;
}
