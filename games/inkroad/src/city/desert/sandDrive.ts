import { emptyLook, tintOf } from '../../sim/worksLook';
import { CELL, STEP } from '../../sim/constants';
import { crewArrived, finishHandling, startHandling } from '../build/deliveries';
import { GAME_PACE, PX_PER_M } from '../../sim/kinematics';
import { bodiesOverlap, bodyAt, sizeOf } from '../../sim/vehicleSize';
import { paramsOf, rearOf } from '../../sim/vehicle/params';
import type { Arrival } from '../../sim/trafficTypes';
import type { Pt, SandCarView } from '../../sim/types';
import { lotById, type City } from '../state';
import { polyLength } from '../geometry';
import { project } from '../../sim/geom';
import { capOn, KEEP, pointsOf, poseOn, rounded, sampleLine, SAND_SPEED } from './sandLine';
import { SAND_TAG, SAND_UID, type SandLine, type SandMover, type SandWay, type WorksTrip } from './sandTypes';
import { bayExit, laneAt, lineIn, lineOut, LEAD, LEAD_IN, sandOf, wayTo, worksGate } from './sandWay';
import { wearLine } from './tracks';
import { aheadClear, atPickStop, bayOf, drawnAbove, dropOf, lineIn as yardIn, outOf, pickLine, pickY, standFor, type Bay, type Stand } from './siteYard';
import { boardedAt, BRISK, doorToward, dropSeconds, onFoot } from './crewStop';
import { clockAt } from '../clock';
import { workOf } from './worksLoad';

/**
 * The works' vehicles off the road: a car from the gate drives the road in the traffic as far as it helps, stops
 * where it turns off (a stand-in holds its lane), then drives over the sand to the site and inside. Going home it
 * drives back over the sand, waits at the road's edge for its gap, holds the lane, turns on and becomes traffic again.
 */
/** Gentle on sand, firm when it must (played at the game's pace). */
const ACCEL = 1.2 * PX_PER_M * GAME_PACE * GAME_PACE;
const BRAKE = 2.5 * PX_PER_M * GAME_PACE * GAME_PACE;
/** Px kept between a vehicle and the one ahead on the same line, plus a second of its speed. */
const GAP = 6;
/** Seconds a turn off or on holds the lane. */
const TURN_HOLD = 5;
/** A car leaving waits at the edge until nobody in the lane comes within this many seconds. */
const LANE_GAP = 3;
const SEEN = { x: 0, y: 0, a: 0 };
/** Px ahead a driver on the sand looks for another vehicle crossing its way (its stopping distance at the sand's speed), and in steps of. */
const PROBE = 120;
const PROBE_STEP = 6;
/** Seconds of clock a vehicle stands at its stand at least (about 20 minutes: a lorry unloads), however late it came. */
const AT_STAND = 3;
/** Px of clearance two bodies keep in a yard (bodiesOverlap's slack: negative keeps them apart). */
const YARD_SLACK = -1;
/** Radians between two headings past which the other is turning across one's way, and the clearance kept from it. */
const TURNING = 0.15;
const TURN_SLACK = -4;
/** Px from a site's gate on the sand within which the yard's clearance holds. */
const GATE_REACH = 40;
/** px/s at least a vehicle rolls on at as it joins the lane. */
const MERGE_V = 4;
/** Px past its line's end it would roll to a stop: it joins the lane moving. */
const ROLL_ON = 30;
/** Px from where it turns off within which a vehicle turning off keeps the edge busy for one turning on. */
const TURN_ROOM = 90;

/** Today's works trip goes on the road at the gate; false when the gate has no room yet (it tries again). */
export function sendIn(c: City, trip: WorksTrip): boolean {
  const way = wayTo(c, trip.site);
  const gate = worksGate(c);
  if (!way || gate === null) return true;
  const uid = c.traffic.spawn({ from: { gate }, to: way.arrive, kind: trip.kind, tint: trip.tint, value: 1, tag: SAND_TAG });
  if (uid < 0) return false;
  sandOf(c).coming.set(uid, { ...trip, way });
  return true;
}

/** A trip already under way at dawn: it stands on its line as far as it would have come (inside, if it got there). */
export function placeOnSand(c: City, trip: WorksTrip, late: number): boolean {
  const way = wayTo(c, trip.site);
  if (!way) return true;
  const r = c.net.roads.find((x) => x.id === way.arrive.road);
  if (!r) return true;
  const lane = laneAt(r, way.arrive.s, way.arrive.dir);
  const line = lineIn(way, { x: lane.p.x, y: lane.p.y, a: Math.atan2(lane.t.y, lane.t.x) });
  const st = sandOf(c);
  const s = Math.min(line.len, late * SAND_SPEED);
  poseOn(line, s, SEEN);
  // Nobody of any site within two lengths of where it would stand (the lines share the track): else it comes next
  // step; one that would stand at the gate, taken, is still on the road behind them and drives in by the gate (seed 1:
  // a dozen waiting to be set down at the port's gate held the whole timetable).
  if (st.movers.some((o) => Math.hypot(o.x - SEEN.x, o.y - SEEN.y) < sizeOf(trip.kind).len * 2 + GAP)) return s >= line.len ? sendIn(c, trip) : false;
  const id = st.nextId++;
  st.movers.push({
    id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'in', line, s, v: s < line.len ? capOn(line, s) : 0,
    x: SEEN.x, y: SEEN.y, a: SEEN.a, x0: SEEN.x, y0: SEEN.y, a0: SEEN.a, leaveAt: trip.leave, block: -1, way, stand: -1, workAt: Infinity,
    ...(trip.cargo !== undefined ? { cargo: trip.cargo } : {}),
  });
  const m = st.movers[st.movers.length - 1]!;
  // Already at its site's gate: it came, with its workers (counted as one arriving there now is).
  if (s >= line.len) { count(c, m.kind); enterYard(c, m); }
  return true;
}

/** A works vehicle reached the end of its road part: the turn off onto the sand, or (going home) the gate. */
export function sandArrive(c: City, a: Arrival): boolean {
  if (a.tag !== SAND_TAG) return false;
  const st = sandOf(c);
  const trip = st.coming.get(a.uid);
  const pose = c.traffic.poseOf(a.uid);
  st.coming.delete(a.uid);
  c.traffic.remove(a.uid);
  const way = trip ? setOffWay(c, trip) : null;
  if (!trip || !way || !pose) return true;
  const id = st.nextId++;
  // On the sand or off its street, the same: it turns off, holding the lane, and drives to the site's gate.
  const line = lineIn(way, pose);
  st.movers.push({
    id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'in', line, s: 0, v: Math.max(0, pose.v ?? 0),
    x: pose.x, y: pose.y, a: pose.a, x0: pose.x, y0: pose.y, a0: pose.a, leaveAt: trip.leave,
    // Its stand-in holds the lane until its body is off it: off a road's dead end too, where one behind would arrive
    // on top of it while it waits to merge beside another (seed 1's first workday).
    block: c.traffic.block(way.arrive, TURN_HOLD, 4, trip.kind), way, stand: -1, workAt: Infinity,
    ...(trip.cargo !== undefined ? { cargo: trip.cargo } : {}),
  });
  return true;
}

/** The way a works vehicle set off on, while its road is still there (it arrived where it turns off); else today's. */
function setOffWay(c: City, trip: WorksTrip & { readonly way?: SandWay }): SandWay | null {
  const w = trip.way;
  return w && c.net.roads.some((r) => r.id === w.arrive.road) ? w : wayTo(c, trip.site);
}

/** A works vehicle that gave up on the road leaves the map; its trip is not made. */
export function sandGaveUp(c: City, a: Arrival): boolean {
  if (a.tag !== SAND_TAG) return false;
  sandOf(c).coming.delete(a.uid);
  c.traffic.remove(a.uid);
  return true;
}

/** The sand's two ways: in to a site's gate, out to the road (vehicles on one way share its line). */
const wayKind = (m: SandMover): 'in' | 'out' | null => (m.phase === 'in' ? 'in' : m.phase === 'out' || m.phase === 'edge' ? 'out' : null);

/** Px of track east of where a vehicle turns up onto it within which one from the other line, coming, makes it wait. */
const MERGE_LOOK = 400;

/** Someone from the other line coming west along the track towards where it would turn up onto it (it lets them by)? */
function comingAlong(c: City, m: SandMover, b: Bay, x: number): boolean {
  const y = b.trackY - KEEP;
  return sandOf(c).movers.some((o) => o.site !== m.site && (o.phase === 'out' || o.phase === 'edge') && Math.abs(o.y - y) < 6 && o.x > x - sizeOf(o.kind).len && o.x - x < MERGE_LOOK);
}

/** Px of track west of where a vehicle turns up across it within which one coming in makes it wait in its line. */
const ARRIVE_LOOK = 320;

/** One of the other line coming in along the track towards where it would cross (it waits in its line, off the band). */
function arriving(c: City, m: SandMover, b: Bay, x: number): boolean {
  const y = b.trackY + KEEP;
  // Only those whose way in runs on past it (buses for their line turn off the track before the lorries' pull-outs).
  const passes = (o: SandMover): boolean => !!o.line && o.line.xs[o.line.xs.length - 1]! > x - sizeOf(o.kind).len;
  // Its own line's too at a pull-through: a lorry coming in to the spot's swing round passes every pull-out (one stopped
  // on one, seed 1). Buses come in behind their line's rear and wait there for its front to go: never for them.
  return sandOf(c).movers.some((o) => o !== m && (o.site !== m.site || b.pull) && o.phase === 'in' && Math.abs(o.y - y) < 8 && o.x < x + sizeOf(o.kind).len && x - o.x < ARRIVE_LOOK && passes(o));
}

/**
 * One of another line already waiting to turn up onto the track further along it (the way both go): it is let out
 * first, as a driver leaves a gap for a car waiting at a side road (the lorries' evening stream held the buses past eight).
 */
function lettingOut(c: City, m: SandMover, b: Bay, x: number): boolean {
  return sandOf(c).movers.some((o) => o.site !== m.site && o.crossWaiting === true && o.phase === 'out' && (x - o.x) * -b.dir > sizeOf(o.kind).len);
}

/** Someone of the other line on the track near where it would cross, or waiting to (it waits in its line, never in the band). */
const trackBusy = (c: City, m: SandMover, b: Bay, x: number): boolean => comingAlong(c, m, b, x) || arriving(c, m, b, x) || lettingOut(c, m, b, x);

/** Px along its way out where it waits, off the band, before turning up across the track while that is busy (else Infinity). */
function crossWait(c: City, m: SandMover): number {
  m.crossWaiting = false;
  const b = bayFor(c, m);
  if (!b || m.way?.linked || !m.line) return Infinity;
  const up = linkedEdge(c, m);
  if (m.s > up + 0.5) return Infinity;
  poseOn(m.line, up, SEEN_UP);
  if (!trackBusy(c, m, b, SEEN_UP.x)) return Infinity;
  // Waiting at it (not still rolling up to it): those behind it on the track's way let it out.
  m.crossWaiting = m.s >= up - 2;
  return up;
}
const SEEN_UP = { x: 0, y: 0, a: 0 };

/** Px of free line ahead of a mover on the sand: to the back of the next vehicle on the same way (the yard uses bodies). */
function roomAhead(c: City, m: SandMover): number {
  let room = Infinity;
  const half = sizeOf(m.kind).len / 2;
  const mine = wayKind(m);
  if (!mine) return room;
  for (const o of sandOf(c).movers) {
    // One just gone on into the yard from the way's end is still ahead of those coming in behind it.
    if (mine === 'in' && o !== m && o.site === m.site && o.phase === 'yard' && o.line && !o.movingUp && !o.pick) room = Math.min(room, m.line!.len - m.s + o.s - half - sizeOf(o.kind).len / 2 - GAP);
    if (o === m || o.site !== m.site || wayKind(o) !== mine) continue;
    // A newer one off the road's end beside it lets it merge first (roomCrossing): it is not ahead (both stood, seed 1).
    if (mergingAbreast(m, o) && m.id < o.id && sideOff(m, o) > LANE_SIDE) continue;
    // Out of the lorries' pull-through by its street each stand's way ends at its own join: no queue along a shared way.
    if (ownJoins(m, o)) continue;
    // Ways in all end at the site's gate; ways out all end in the road's lane (lorries start from their own stands).
    const d = (m.line!.len - m.s) - (o.line!.len - o.s);
    if (d > 0 || (d === 0 && o.id < m.id)) room = Math.min(room, d - half - sizeOf(o.kind).len / 2 - GAP);
  }
  return room;
}

/** Two leaving by their street to joins of their own (lorries from different stands): neither is behind the other. */
const ownJoins = (m: SandMover, o: SandMover): boolean =>
  wayKind(m) === 'out' && !!m.way?.linked && !!o.way?.linked && Math.abs(m.way.leave.s - o.way.leave.s) > 1;

/**
 * Two of a site's vehicles on its way in: when each is in the other's way, the queue's order decides (roomAhead, by
 * the way left to the gate), never the trip's age as well (the two orders held each other: lorries stood all night, seed 3).
 */
const queuedIn = (m: SandMover, o: SandMover): boolean => m.phase === 'in' && o.phase === 'in' && o.site === m.site;

/** Is m ahead of o in their site's queue in (less way left to the gate; the older trip on a tie)? */
const nearerGate = (m: SandMover, o: SandMover): boolean => {
  const d = (m.line!.len - m.s) - (o.line!.len - o.s);
  return d < 0 || (d === 0 && m.id < o.id);
};

/** The first px along m's line (within PROBE) where its body would touch `body`, or Infinity. */
function touchAlong(m: SandMover, body: ReturnType<typeof bodyAt>, slack = GAP / 2): number {
  const line = m.line;
  if (!line) return Infinity;
  const at = { x: 0, y: 0, a: 0 };
  for (let d = PROBE_STEP; d <= PROBE && m.s + d <= line.len; d += PROBE_STEP) {
    poseOn(line, m.s + d, at);
    if (bodiesOverlap(bodyAt(m.kind, at.x, at.y, at.a), body, slack)) return d;
  }
  return Infinity;
}

/**
 * Px along its line before its body would touch another vehicle (one crossing its way, or standing at a stand). When
 * both would touch the other, the older trip goes on and the newer waits; one that would run into a vehicle standing
 * or crossing in front of it always waits.
 */
function roomCrossing(c: City, m: SandMover): number {
  const own = sizeOf(m.kind);
  let room = Infinity;
  for (const o of sandOf(c).movers) {
    if (o === m || Math.hypot(o.x - m.x, o.y - m.y) > PROBE + own.len * 2) continue;
    // Two that came off a two-lane road's end side by side: the newer lets the other merge ahead first.
    if (mergingAbreast(m, o) && m.id > o.id) return 0;
    // In a yard and its gate vehicles pass close by: they keep a px clear, not just short of touching.
    // A body still turning swings its tail as it straightens: keep clear of it as in a yard.
    const turning = Math.abs(Math.atan2(Math.sin(o.a - m.a), Math.cos(o.a - m.a))) > TURNING;
    const slack = byGate(m) || byGate(o) ? YARD_SLACK : turning ? TURN_SLACK : GAP / 2;
    const d = Math.min(touchAlong(m, bodyAt(o.kind, o.x, o.y, o.a), slack), sweepTouch(m, o, turning, slack));
    if (d === Infinity) continue;
    // Both in each other's way: the one the other is already in front of (it would touch it sooner) waits.
    const back = Math.min(touchAlong(o, bodyAt(m.kind, m.x, m.y, m.a), slack), sweepTouch(o, m, turning, slack));
    // Two of a site's on the way in go in the queue's order (roomAhead), so neither holds the other (seed 3's night).
    if (queuedIn(m, o) ? back < Infinity && nearerGate(m, o) : back < d || (back === d && m.id < o.id)) continue;
    room = Math.min(room, Math.max(0, d - PROBE_STEP - GAP / 2));
  }
  return room;
}

/** Px along a vehicle's way out ahead of it whose body one coming in keeps clear of (its swing up across the track), in steps of. */
const SWEEP = 72;
const SWEEP_STEP = 12;
const SWEEP_AT = { x: 0, y: 0, a: 0 };

/** One coming in stops short of where a vehicle turning up across its way will swing, not just where it is now. */
function sweepTouch(m: SandMover, o: SandMover, turning: boolean, slack: number): number {
  // One standing still swings nowhere (its own look ahead keeps it off m's body once it sets off).
  if (!turning || m.phase !== 'in' || o.phase !== 'out' || !o.line || o.v < STANDING) return Infinity;
  const here = bodyAt(m.kind, m.x, m.y, m.a);
  let d = Infinity;
  for (let k = SWEEP_STEP; k <= SWEEP; k += SWEEP_STEP) {
    poseOn(o.line, Math.min(o.line.len, o.s + k), SWEEP_AT);
    const swing = bodyAt(o.kind, SWEEP_AT.x, SWEEP_AT.y, SWEEP_AT.a);
    // Already in its swing: stopping there only blocks it, so it drives on clear (and the other waits on its body).
    if (bodiesOverlap(here, swing, slack)) return Infinity;
    d = Math.min(d, touchAlong(m, swing, slack));
  }
  return d;
}
/** px/s under which a vehicle counts as standing (it swings nobody's way). */
const STANDING = 0.5;

/** Px of its way in from the road within which a vehicle is still merging onto the track. */
const MERGING = 60;

/** Both just off the road on their ways in, side by side (bodies overlapping along the way, a lane or so apart)? */
function mergingAbreast(m: SandMover, o: SandMover): boolean {
  if (m.phase !== 'in' || o.phase !== 'in' || m.s > MERGING || o.s > MERGING) return false;
  const tx = Math.cos(m.a), ty = Math.sin(m.a), dx = o.x - m.x, dy = o.y - m.y;
  const along = dx * tx + dy * ty, side = Math.abs(dx * ty - dy * tx);
  const a = sizeOf(m.kind), b = sizeOf(o.kind);
  return Math.abs(along) < (a.len + b.len) / 2 + GAP && side < (a.wid + b.wid) / 2 + LANE_SIDE;
}
/** Px sideways between two bodies' middles, across m's heading (one behind the other in a lane: about 0). */
const sideOff = (m: SandMover, o: SandMover): number => Math.abs((o.x - m.x) * Math.sin(m.a) - (o.y - m.y) * Math.cos(m.a));

/** Px beyond touching sideways within which two vehicles count as abreast in neighbouring lanes. */
const LANE_SIDE = 6;

/** Inside a site's yard, or within its gate's reach on the sand. */
const byGate = (m: SandMover): boolean => m.phase === 'yard' || m.phase === 'back' || m.phase === 'site'
  || (m.phase === 'out' && m.s < GATE_REACH) || (m.phase === 'in' && m.line !== null && m.line.len - m.s < GATE_REACH);

/** The speed it may have now: the sand's, the corner's, the room ahead's, and a stop at the line's end. */
function speedFor(c: City, m: SandMover, stopAt: number): number {
  const line = m.line!;
  const ahead = Math.max(0, Math.min(roomAhead(c, m), roomCrossing(c, m)));
  const toStop = Math.max(0, stopAt - m.s);
  const look = Math.min(line.len, m.s + Math.max(8, m.v * 1.5));
  const want = Math.min(capOn(line, m.s), capOn(line, look), Math.sqrt(2 * BRAKE * 0.6 * toStop), Math.sqrt(2 * BRAKE * 0.6 * ahead), ahead / 1);
  return Math.max(0, Math.min(m.v + ACCEL * STEP, Math.max(m.v - BRAKE * STEP, want)));
}

/** Move along its line by a step (never past its end; `stopAt` past the end lets it roll on into the lane). */
function roll(c: City, m: SandMover, stopAt: number): void {
  const line = m.line!;
  m.x0 = m.x; m.y0 = m.y; m.a0 = m.a;
  m.v = speedFor(c, m, stopAt);
  m.stall = m.v < 0.5 && m.s < Math.min(stopAt, line.len) - 1 ? (m.stall ?? 0) + STEP : 0;
  // Never into the body ahead, however fast it came off the road (it stops short, as a driver would brake hard).
  const ahead = m.v > 0 ? Math.max(0, Math.min(roomAhead(c, m), roomCrossing(c, m))) : 0;
  m.s = Math.min(stopAt, line.len, m.s + Math.min(m.v * STEP, ahead));
  if (m.v * STEP > ahead) m.v = ahead / STEP;
  poseOn(line, m.s, SEEN);
  m.x = SEEN.x; m.y = SEEN.y; m.a = SEEN.a;
}

/** Once its body is off the lane the stand-in that held it goes. */
function freeLane(c: City, m: SandMover): void {
  if (m.block >= 0 && m.s > LEAD_IN + sizeOf(m.kind).len * 0.75) { c.traffic.remove(m.block); m.block = -1; }
}

/** In: over the sand to the site's gate, where it drives inside (hidden for its stay); its wheels wear the track. */
function stepIn(c: City, m: SandMover): void {
  if (dropQueued(c, m)) return;
  roll(c, m, crossingOut(c, m) ? m.s : Math.min(holdAt(c, m), m.line!.len));
  freeLane(c, m);
  if (m.s < m.line!.len - 0.5 || !standFree(c, m)) return;
  wearLine(c, pointsOf(m.line!));
  count(c, m.kind);
  if (m.block >= 0) { c.traffic.remove(m.block); m.block = -1; }
  enterYard(c, m);
}

/** Px along a lorry's way in from the delivery spot's waiting place back to the hold by the gate. */
const holdBack = (b: Bay): number => (b.holdX === undefined ? 0 : b.entryX - b.holdX);

/** Past the hold by the gate: standing at a stand, driving to one, or on the way in beyond the hold. */
const pastHold = (b: Bay, o: SandMover): boolean =>
  ((o.phase === 'yard' || o.phase === 'site') && o.stand >= 0) || (o.phase === 'in' && !!o.line && o.s >= o.line.len - holdBack(b) - 0.5);

/** Where a lorry stops by the gate while every stand and the waiting place by the swing round are taken (else no hold). */
function holdAt(c: City, m: SandMover): number {
  const b = bayFor(c, m);
  if (!b?.pull || b.holdX === undefined || !m.line || pastHold(b, m)) return Infinity;
  const past = sandOf(c).movers.filter((o) => o !== m && o.site === m.site && pastHold(b, o)).length;
  const hold = m.line.len - holdBack(b);
  // Off a street past the gate there is no hold behind it: it never stands in the street's lane waiting.
  if (hold < LEAD_IN + sizeOf(m.kind).len) return Infinity;
  return past < b.stands.length + 1 ? Infinity : hold;
}

/** The works line the vehicle stands in. */
const bayFor = (c: City, m: SandMover): Bay | null => bayOf(c, m.site);

/** Into a site on its street: one just turning out of its gate crosses where it would turn in (it waits in its lane). */
const crossingOut = (c: City, m: SandMover): boolean =>
  m.way?.linked === true && m.s < 1 && sandOf(c).movers.some((o) => o.site === m.site && o.phase === 'edge');

/** Is a stand free for it inside its site (else it waits at the gate, seen, until one is)? */
function standFree(c: City, m: SandMover): boolean {
  const b = bayFor(c, m);
  return !b || standFor(c, m, b) >= 0;
}

/** On from the way's end round to its stand in the line (a bus stops by the gate on the way, dropping its crew). */
function enterYard(c: City, m: SandMover): void {
  const b = bayFor(c, m);
  const i = b ? standFor(c, m, b) : -1;
  const stand = b?.stands[i];
  // Every stand taken: it waits where its way ended, seen (it goes on once one frees).
  if (b && !stand) return;
  // No line for its site: it stands where it is, seen, and leaves from there.
  if (!b || !stand) { Object.assign(m, { phase: 'site', stand: -1, v: 0 }); return; }
  const line = facing(yardIn(b, { x: m.x, y: m.y }, stand), m.a);
  Object.assign(m, { phase: 'yard', line, s: 0, stand: i, movingUp: false, dropLineS: b.bus ? nearestS(line, dropOf(b)) : undefined });
}

/** Px along a line to its sample nearest a point. */
function nearestS(line: SandLine, p: Pt): number {
  let best = 0, d = Infinity;
  for (let i = 0; i < line.xs.length; i++) {
    const k = Math.hypot(line.xs[i]! - p.x, line.ys[i]! - p.y);
    if (k < d) { d = k; best = i; }
  }
  return (best / Math.max(1, line.xs.length - 1)) * line.len;
}

/** A bus's crew on foot between its door at a stop by the yard gate and the gate: in after the drop, out to board. */
function crewWalk(c: City, m: SandMover, b: Bay, door: Pt, out: boolean): void {
  m.walk = { door: doorToward(door.x, door.y, out ? 0 : m.a, b.gate), gate: b.gate, since: c.clock, out, crew: c.def.growth?.works.routine.seats ?? 0 };
}

/** Standing at the morning's drop while its crew steps off (the bus stands still: its pose before is its pose now). */
const atStop = (c: City, m: SandMover): boolean => !!m.walk && !m.walk.out && c.clock - m.walk.since < dropSeconds(m.walk);

/** Px from a bus's door to the yard gate within which a bus held in the queue in drops its crew where it stands. */
const DROP_REACH = 60;

/**
 * A bus held in the queue in by the gate (on the track or in the turn down) drops its crew where it stands, as drivers
 * open the doors in a queue at a works gate: true while it stands dropping (the queue moves on behind it otherwise).
 */
function dropQueued(c: City, m: SandMover): boolean {
  const b = bayFor(c, m);
  if (m.kind !== 'bus' || !b?.bus) return false;
  if (m.walk) { if (!atStop(c, m)) return false; roll(c, m, m.s); return true; }
  if (m.v >= STANDING) return false;
  const door = doorToward(m.x, m.y, m.a, b.gate);
  if (Math.hypot(door.x - b.gate.x, door.y - b.gate.y) > DROP_REACH) return false;
  crewWalk(c, m, b, { x: m.x, y: m.y }, false);
  roll(c, m, m.s);
  return true;
}

/** On its way in a bus stops beside the yard gate to drop its crew (once), then drives on to its stand; false once past. */
function dropping(c: City, m: SandMover): boolean {
  const b = bayFor(c, m);
  if (!b || m.dropLineS === undefined) return false;
  if (dropQueued(c, m)) return true;
  if (!m.walk) {
    roll(c, m, m.dropLineS);
    if (m.s >= m.dropLineS - 0.5 && m.v < STANDING) crewWalk(c, m, b, { x: m.x, y: m.y }, false);
    return true;
  }
  if (!atStop(c, m)) return false;
  roll(c, m, m.s);
  return true;
}

/** The line's headings a whole turn up or down so it starts on the heading the vehicle has (no spin as it sets off). */
function facing(line: SandLine, a: number): SandLine {
  const k = Math.round((a - line.hs[0]!) / (2 * Math.PI)) * 2 * Math.PI;
  if (k !== 0) for (let i = 0; i < line.hs.length; i++) line.hs[i] = line.hs[i]! + k;
  // A degree or two off (the line before ended a hair short of square): eased over its first samples, no kink.
  const off = a - line.hs[0]!;
  if (Math.abs(off) < EASE_MOST) for (let i = 0; i < Math.min(EASE_SAMPLES, line.hs.length); i++) line.hs[i] = line.hs[i]! + off * (1 - i / EASE_SAMPLES);
  return line;
}
/** Radians of heading a new line's start is eased into, at most, and over how many samples (2 px each). */
const EASE_MOST = 0.15;
const EASE_SAMPLES = 6;

/** Round the loop to its stand in one move (a bus's crew get off there, never in the band); it works until its hour. */
function stepYard(c: City, m: SandMover): void {
  if (m.pick) { stepPick(c, m); return; }
  if (!m.movingUp && dropping(c, m)) return;
  roll(c, m, m.line!.len);
  if (m.s < m.line!.len - 0.5) return;
  m.phase = 'site';
  m.v = 0;
  // In the holding area it only waits for a stand: its load is handled once it pulls up at one.
  if (waiting(c, m)) return;
  // A while at least once it first pulls up, however late it came (moving up the line later adds nothing).
  // A lorry stays until its load is handled, however late it came (a few minutes); a bus leaves by the works day's end.
  if (m.workAt === Infinity) { m.workAt = c.clock; m.leaveAt = Math.min(standUntil(c, m), m.cargo !== undefined ? clockAt(LORRIES_OFF, 'work') : lastLeave(c)); }
}

/** Standing in the holding area (a place that is not a stand): it waits to move up. */
const waiting = (c: City, m: SandMover): boolean => m.stand >= 0 && bayFor(c, m)?.stands[m.stand]?.wait === true;

/** Until when it stands: a lorry while its load is handled, a bus until its hour (a while at least, however late). */
const standUntil = (c: City, m: SandMover): number =>
  m.cargo !== undefined ? c.clock + Math.max(AT_STAND, handleOn(c, m)) : Math.max(m.leaveAt, c.clock + AT_STAND);

/** The hour by which a lorry has left its stand whatever its load (nothing stands on the sand after eight). */
const LORRIES_OFF = 19;

/** A lorry's load starts being handled as it pulls up (tipped, poured, lifted off): the seconds it takes. */
function handleOn(c: City, m: SandMover): number {
  if (m.cargo === undefined) return 0;
  m.handleS = startHandling(c, m.cargo);
  return m.handleS;
}

/** A lorry drives off its stand: what it unloaded goes into the site's stock (none if it never stood). */
function handedOver(c: City, m: SandMover): void {
  if (m.cargo === undefined) return;
  finishHandling(c, m.cargo, m.workAt === Infinity ? 0 : c.clock - m.workAt, m.handleS ?? 0);
  m.carried = workOf(c, m).load;
  m.cargo = undefined;
  // It goes home empty, and wears the empty look on the road too.
  if (m.carried && m.carried !== 'crew') m.tint = tintOf(emptyLook(m.carried));
}

/** The works day's end: every works vehicle leaves by then, so nothing stands on the sand at night. */
const lastLeave = (c: City): number => clockAt(c.def.growth?.works.routine.buses.leave[1] ?? 17.5, 'work');

/** Someone just out of the site's gate (waiting there for its gap): the next one stops a length short of it. */
const gateBusy = (c: City, m: SandMover): boolean =>
  sandOf(c).movers.some((o) => o !== m && o.site === m.site && (o.phase === 'out' || o.phase === 'edge') && o.s < sizeOf(o.kind).len + GAP * 2);

/** Where a vehicle leaving may roll to: the line's front, or a length short of one just gone out of it. */
function backStop(c: City, m: SandMover): number {
  return m.line!.len - (gateBusy(c, m) ? sizeOf(m.kind).len + GAP * 2 : 0);
}

/** From its stand forwards to the line's front, at its hour; then out and up onto the track. */
function stepBack(c: City, m: SandMover): void {
  roll(c, m, Math.max(m.s, backStop(c, m)));
  if (m.s < m.line!.len - 0.5) return;
  m.stand = -1;
  leaveSite(c, m);
}

/** One more vehicle reached its site today, with its workers. */
function count(c: City, kind: SandMover['kind']): void {
  const st = sandOf(c);
  st.vehicles += 1;
  if (kind === 'truck') st.lorries = (st.lorries ?? 0) + 1;
  st.workers += kind === 'bus' ? c.def.growth?.works.routine.seats ?? 0 : 1;
  // A bus's crew steps off and walks in to work on the port.
  if (kind === 'bus') crewArrived(c, c.def.growth?.works.routine.seats ?? 0);
}

/** At its stand until its hour (a lorry moves up while it waits); then away: a lorry on its own way, a bus once none is ahead. */
function stepSite(c: City, m: SandMover): void {
  const b = bayFor(c, m);
  const stand = b && m.stand >= 0 ? b.stands[m.stand] : undefined;
  if (stand?.wait) { if (!giveUp(c, m, stand)) moveUp(c, m, b!); return; }
  if (b?.bus && stand) { if (pickNow(c, m)) startPick(c, m, b); return; }
  if (c.clock >= m.leaveAt && leaves(c, m, b, stand)) return;
  if (b?.pull && moveUp(c, m, b)) return;
}

/** Past the lorries' hour one still waiting in the holding area goes home unloaded (nothing stands on the sand at night). */
function giveUp(c: City, m: SandMover, stand: Stand): boolean {
  if (c.clock < clockAt(LORRIES_OFF, 'work')) return false;
  leaveSite(c, m, stand);
  return m.phase === 'out';
}

/** Its hour came: does it set off now (a lorry on its own way out, a bus in a convoy once none stands ahead)? */
function leaves(c: City, m: SandMover, b: Bay | null, stand: Stand | undefined): boolean {
  if (!b || !stand) { leaveSite(c, m); return true; }
  if (!b.pull && !aheadClear(c, m)) return false;
  if (trackBusy(c, m, b, outOf(b, stand).x)) return false;
  leaveSite(c, m, stand);
  return m.phase === 'out';
}

/** Clock seconds before its hour a bus leaves its stand for the pick-up by the gate (15 game minutes at the shift's end). */
const pickEarly = (c: City): number => {
  const h = c.def.growth?.works.routine.buses.leave[0] ?? 14;
  return clockAt(h, 'work') - clockAt(h - PICK_MINUTES / 60, 'work');
};
/** Game minutes before its hour a bus pulls out of the line to collect its crew at the gate. */
const PICK_MINUTES = 15;

/** Time to go round to the pick-up: its hour is near, its crew is in (none still on foot), and nobody stands ahead of it. */
const pickNow = (c: City, m: SandMover): boolean =>
  c.clock >= m.leaveAt - pickEarly(c) && !(m.walk && onFoot(m.walk, c.clock)) && aheadClear(c, m);

/** Off its stand forwards, round at the line's west end into the pick-up lane, east to the drop-off by the gate. */
function startPick(c: City, m: SandMover, b: Bay): void {
  const line = facing(pickLine(b, { x: m.x, y: m.y }), m.a);
  Object.assign(m, { phase: 'yard', pick: true, line, s: 0, v: 0, stand: -1, movingUp: false, dropLineS: undefined });
}

/**
 * At the pick-up a bus pulls up behind the one ahead; within the drop-off it stands while its crew walks out of the
 * gate to its door and boards (every figure that walked in), then it rolls on to the front and leaves up to the track.
 */
function stepPick(c: City, m: SandMover): void {
  const b = bayFor(c, m);
  if (!b) { leaveSite(c, m); return; }
  if (m.walk?.out && c.clock < boardedAt(m.walk)) { roll(c, m, m.s); return; }
  // Its crew aboard, it sets off from where it stands, behind any still ahead of it (they leave in the lane's order).
  if (m.walk?.out) { leaveSite(c, m); return; }
  roll(c, m, m.line!.len);
  if (m.v < STANDING && atPickStop(b, m.x, m.y)) pickUp(c, m, b);
}

/** Px from the gate to a door beyond which its crew walks out faster than a stroll. */
const BRISK_FROM = 30;

/** The crew comes out of the gate and walks to the bus's door as it stands (they board one after another). */
function pickUp(c: City, m: SandMover, b: Bay): void {
  m.v = 0;
  const door = doorToward(m.x, m.y, m.a, b.gate);
  // To a bus further back they walk briskly (up to twice the pace): the drop-off's buses board at once.
  const pace = Math.min(BRISK, Math.max(1, Math.hypot(door.x - b.gate.x, door.y - b.gate.y) / BRISK_FROM));
  m.walk = { door, gate: b.gate, since: c.clock, out: true, crew: c.def.growth?.works.routine.seats ?? 0, boardAt: c.clock, pace };
}

/** The one ahead drove off: it moves up a stand along the line, next to the one before (the line keeps its front full). */
function moveUp(c: City, m: SandMover, b: Bay): boolean {
  const to = b.stands[m.stand - 1];
  const held = (o: SandMover): boolean => o !== m && o.site === m.site && (o.phase === 'yard' || o.phase === 'site') && o.stand === m.stand - 1;
  if (!to || sandOf(c).movers.some(held)) return false;
  Object.assign(m, { phase: 'yard', line: facing(lineTo(m, to.at), m.a), s: 0, stand: m.stand - 1, drop: undefined, movingUp: true });
  return true;
}

/** A straight line from where it stands to a point ahead in its lane. */
const lineTo = (m: SandMover, p: { x: number; y: number }): ReturnType<typeof sampleLine> => sampleLine([{ x: m.x, y: m.y }, p]);

/** Out of the site's gate over the sand (or the few metres to its street), when nobody is just out ahead of it. */
function leaveSite(c: City, m: SandMover, stand?: Stand): void {
  const found = wayTo(c, m.site) ?? m.way;
  const exit = found ? bayExit(c, m.site, found, stand, m.pick ? { x: m.x, y: m.y } : undefined) : null;
  const way = exit?.way ?? found;
  if (!way) return;
  const lane = c.traffic.entryPose({ from: way.leave, to: { gate: worksGate(c) ?? -1 }, kind: m.kind, value: 1, tag: SAND_TAG });
  const to = lane ?? { x: way.onAt.x, y: way.onAt.y, a: 0 };
  const line = exit ? exitLine(exit.pts, way.onAt, to) : lineOut(way, to);
  // Nobody just out ahead of it (the way in keeps to its own side of the track).
  // From a stand it starts behind those ahead on the shared way and follows them (the room ahead keeps it back).
  const busy = !stand && !m.pick && sandOf(c).movers.some((o) => o.site === m.site && o.phase === 'out' && o.s < sizeOf(o.kind).len + GAP * 2);
  if (busy) return;
  handedOver(c, m);
  Object.assign(m, { phase: 'out', line: facing(line, m.a), s: 0, v: 0, way, stand: -1 });
  poseOn(line, 0, SEEN);
  m.x = m.x0 = SEEN.x; m.y = m.y0 = SEEN.y; m.a = m.a0 = SEEN.a;
}

/** A works line's way out: up onto the track, along it to the road's join and into the lane (no repeated points). */
function exitLine(pts: readonly { x: number; y: number }[], onAt: { x: number; y: number }, to: { x: number; y: number; a: number }): ReturnType<typeof sampleLine> {
  const before = { x: to.x - Math.cos(to.a) * 8, y: to.y - Math.sin(to.a) * 8 };
  const all = [...pts, onAt, before, { x: to.x, y: to.y }].filter((p, i, a) => i === 0 || Math.hypot(p.x - a[i - 1]!.x, p.y - a[i - 1]!.y) > 1);
  return sampleLine(rounded(all));
}

/**
 * A lorry pulling out lets a works bus waiting at the pick-up by the gate go first (they join the street side by side):
 * the lorries' evening stream took every gap and held the buses past eight.
 */
const busFirst = (c: City, m: SandMover): boolean =>
  !m.pick && sandOf(c).movers.some((o) => o.pick === true && o.phase === 'out' && crossNear(m, o));

/** Out: over the sand to the road's edge; with the lane clear it drives on, holds the lane and turns on; else it waits. */
function stepOut(c: City, m: SandMover): void {
  const line = m.line!;
  // At a road's dead end nobody comes along the lane it joins: it follows the one before a length behind, unheld; at a
  // street's turning head cars go round where it joins, so it waits off the head and goes next (endClear).
  const open = atRoadEnd(c, m.way!);
  const head = open && atHead(c, m.way!);
  // Out of a site on its street it waits in its gate (the road's edge is a few metres on, where those turning in pass).
  const edge = m.way?.linked ? linkedEdge(c, m) : Math.max(0, line.len - LEAD - sizeOf(m.kind).len - (head ? END_WAIT : 0));
  if (m.phase === 'out') {
    const near = m.s >= edge - Math.max(4, (m.v * m.v) / (2 * BRAKE * 0.6) + m.v * STEP);
    const turning = near && !open && !convoy(c, m) && (sandOf(c).movers.some((o) => o !== m && sameRoadSpot(c, o.site, m.site) && o.phase === 'edge' && crossNear(m, o)) || busFirst(c, m));
    const go = near && !turning && !outAhead(c, m) && (head ? endClear(c, m) : open || atEdgeClear(c, m));
    (globalThis as { __dbg?: (...a: unknown[]) => void }).__dbg?.('out', m.uid, near, turning, outAhead(c, m), head, open, near && atEdgeClear(c, m), spotFree(c, m), turningOff(c, m), kerbOut(c, m));
    if (!go) { roll(c, m, Math.min(edge, crossWait(c, m))); return; }
    m.phase = 'edge';
    m.edgeSince = undefined;
    m.crossWaiting = false;
    wearLine(c, pointsOf(line));
    holdNear(c, m);
    // Its stand-in holds where it joins (at a turning head too: nobody going round is let into that lane until it is in).
    // In a convoy the one ahead's stand-in holds the spot for both: a second there would stop the first joining.
    if ((!open || head) && !convoy(c, m)) m.block = kerbOut(c, m) ? c.traffic.block(behindJoin(m), crossHold(m), 4, m.kind) : c.traffic.block(m.way!.leave, head ? END_HOLD : TURN_HOLD, 4, m.kind);
  }
  roll(c, m, line.len + ROLL_ON);
  if (m.s < line.len - 0.5) return;
  joinTraffic(c, m);
}

/**
 * Another of its line still waiting to go out nearer the line's front: it goes first (one behind that turned out
 * first would wait on its body while the one in front waits on its turn: neither would ever go).
 */
function outAhead(c: City, m: SandMover): boolean {
  const b = bayFor(c, m);
  // Out of the pick-up the buses head east to their turn up; out of a line, west.
  const dir = m.pick ? 1 : b?.dir ?? 1;
  return !!b && sandOf(c).movers.some((o) => o !== m && o.site === m.site && o.phase === 'out' && (o.x - m.x) * dir > 1);
}

/** Px more it waits back from a street's dead end than from a road's edge: clear of the paving cars turn round on. */
const END_WAIT = 24;
/** Seconds its stand-in holds the lane at a dead end: its roll on from off the street's end, at a crawl. */
const END_HOLD = 10;
/** Px of lane past where it joins that must be free of bodies at a dead end (a lorry's length and a gap). */
const END_AHEAD = 40;

/**
 * At a street's dead end: nobody turning round there or let into its lane from the turn, nobody standing where it
 * joins, and its stand-in could take the spot (it rolls on only then, as a lorry at a cul-de-sac's gate waits).
 */
function endClear(c: City, m: SandMover): boolean {
  const way = m.way!;
  if (!spotFree(c, m)) return false;
  // Ready at the end: the next one round the head waits for it (as a driver going round lets a lorry out of a gate).
  c.traffic.shutTurn(way.leave, END_HOLD);
  if (c.traffic.turningAt(way.leave)) return false;
  return c.traffic.laneClear(way.leave, crossingOf(c, m).a, 0, END_AHEAD, LANE_GAP);
}

/** Px from a road's end within which its works vehicles turn off and on straight off its end. */
const END_REACH = CELL * 1.5 + LEAD + 4;

/** Does the way join its road at the road's dead end? */
function atRoadEnd(c: City, w: SandWay): boolean {
  const r = c.net.roads.find((x) => x.id === w.leave.road);
  if (!r) return false;
  const len = r.line.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - r.line[i]!.x, p.y - r.line[i]!.y), 0);
  const deadEnd = (end: 0 | 1): boolean => !c.net.roads.some((o) => o.id !== r.id && (end === 0 ? [o.a, o.b].includes(r.a) : [o.a, o.b].includes(r.b)));
  return (w.leave.s > len - END_REACH && deadEnd(1)) || (w.leave.s < END_REACH && deadEnd(0));
}

/** Does the way join a street at its dead end, a turning head (src/sim/turningHead.ts)? */
const atHead = (c: City, w: SandWay): boolean => atRoadEnd(c, w) && c.net.roads.find((x) => x.id === w.leave.road)?.type === 'street';

/** Do two sites' works vehicles turn off and on the road at the same place (the port's two lines share the port's way)? */
const sameRoadSpot = (c: City, a: number, b: number): boolean => a === b || (bayOf(c, a) !== null && bayOf(c, b) !== null);

/** Px apart within which two works vehicles cross onto their street at the same place (else they pull out on their own). */
const CROSS_NEAR = 90;
/** Do two leaving vehicles join the road at about the same place (off one road's end, or beside each other by a street)? */
const crossNear = (m: SandMover, o: SandMover): boolean =>
  !m.way || !o.way || !m.way.linked || !o.way.linked || Math.hypot(m.way.onAt.x - o.way.onAt.x, m.way.onAt.y - o.way.onAt.y) < CROSS_NEAR;

/** Is the lane clear enough to turn onto it: nobody coming, nobody standing where it joins, nobody turning off there? */
function atEdgeClear(c: City, m: SandMover): boolean {
  const way = m.way!;
  if (!spotFree(c, m) || turningOff(c, m)) return false;
  // Out of a works line by its street it pulls out across the near lane as a car leaves a kerb.
  if (way.linked && bayFor(c, m) !== null) return kerbClear(c, m);
  return c.traffic.laneClear(way.leave, m.a, 120, 20, LANE_GAP);
}

/** Px behind and past where it joins its lane that must be free of bodies (its swept stretch, as a kerb pull-out's). */
const OWN_BACK = 60, OWN_AHEAD = 20;
/** Seconds of gap in the near lane it wants before crossing it (a slow move: a car's crossing gap and two more). */
const CROSS_GAP_S = 5;

/**
 * Pulling out of a works line across the street's near lane into the far one, like any car leaving a kerb (the owner,
 * November 29): it waits seen (a courteous driver stops short of it), for its own lane clear and a gap in the near
 * one; the longer it has waited, the smaller the gap it takes that the cars coming can still brake firmly for.
 */
function kerbClear(c: City, m: SandMover): boolean {
  const { at, a } = crossingOf(c, m);
  // The one ahead of it in its convoy holds the near lane still: it follows (as buses leave a depot one behind another).
  if (convoy(c, m)) return c.traffic.laneClear(m.way!.leave, a, 0, OWN_AHEAD, LANE_GAP);
  m.edgeSince ??= c.clock;
  const waited = c.clock - m.edgeSince;
  c.traffic.waiting(m.uid, at, a, true, waited, OWN_BACK);
  return c.traffic.laneClear(m.way!.leave, a, OWN_BACK, OWN_AHEAD, LANE_GAP, m.uid, waited) && c.traffic.gapAcross(at, a, CROSS_GAP_S, m.uid) <= 0;
}

/** Where its way out crosses the street (the road beside its turn up) and the heading of the lane it joins. */
function crossingOf(c: City, m: SandMover): { readonly at: { road: number; s: number; dir: 1 | -1 }; readonly a: number } {
  const way = m.way!;
  const r = c.net.roads.find((x) => x.id === way.leave.road)!;
  const s = Math.max(2, Math.min(polyLength(r.line) - 2, project(r.line, way.onAt).s));
  const t = laneAt(r, s, way.leave.dir).t;
  return { at: { road: r.id, s, dir: way.leave.dir }, a: Math.atan2(t.y, t.x) };
}

/** Px short of a works line's turn up to its street where a vehicle leaving waits for its gap (the arc's start). */
const TURN_UP_BACK = 8;

/**
 * Where a vehicle leaving a works line by its street waits: just before it turns up out of the line's lane, not back at
 * its stand (a bus from the line's rear would wait far from the street for a gap it could never use).
 */
function linkedEdge(c: City, m: SandMover): number {
  const b = bayFor(c, m), l = m.line;
  if (!b || !l) return 0;
  const n = l.xs.length;
  const y = m.pick ? pickY(b) : b.laneY;
  for (let k = 0; k < n; k++) if (Math.abs(l.ys[k]! - y) > 1) return Math.max(0, (k / (n - 1)) * l.len - TURN_UP_BACK);
  return 0;
}

/**
 * Seconds its stand-in holds the lane it joins: the whole crossing at a crawl and a turn's hold (it goes once it is in).
 * A fixed 5 s ran out while a bus was still crossing: the cars came on and it stood in the lane, the convoy behind it.
 */
function crossHold(m: SandMover): number {
  return TURN_HOLD + (m.line!.len + ROLL_ON - m.s) / (SAND_SPEED * CRAWL);
}
/** Share of the sand's speed a vehicle crossing onto its street averages (from standing, round the turn up). */
const CRAWL = 0.4;

/**
 * Pulling out by its street from a works line: one of the same line ahead is crossing to the same join and holds the
 * lane (it follows, as buses leave a depot one behind another). Each lorry stand joins the lane at its own spot: one
 * following another to a different join was let in where the other's stand-in or car stood (the two held each other
 * in the street's lane for 9 s), so it waits for its own gap.
 */
function convoy(c: City, m: SandMover): boolean {
  if (!kerbOut(c, m)) return false;
  return sandOf(c).movers.some((o) => o !== m && o.site === m.site && o.phase === 'edge' && o.block >= 0 && !ownJoins(m, o));
}

/** Out of a works line across its street's near lane, as a car leaves a kerb (not off a road's end). */
const kerbOut = (c: City, m: SandMover): boolean => m.way?.linked === true && bayFor(c, m) !== null;

/** Px upstream of where it joins that its stand-in stands: the cars held behind it, the spot in front free to join. */
const JOIN_ROOM = 2;
/** Where a kerb pull-out's stand-in holds the lane: a body's length behind where it joins (its convoy joins in front). */
function behindJoin(m: SandMover): { road: number; s: number; dir: 1 | -1 } {
  const at = m.way!.leave;
  return { road: at.road, s: at.s - at.dir * (sizeOf(m.kind).len + GAP + JOIN_ROOM), dir: at.dir };
}

/**
 * In: its stand-in goes to the next of its convoy still crossing (placed again where it stood, held afresh for that
 * one's crossing), or is lifted when it was the last; the cars held behind it come on only then.
 */
function handOverHold(c: City, m: SandMover): void {
  const next = sandOf(c).movers.filter((o) => o !== m && o.site === m.site && o.phase === 'edge' && o.block < 0).sort((p, q) => q.s - p.s)[0];
  c.traffic.remove(m.block);
  m.block = -1;
  if (next) next.block = c.traffic.block(behindJoin(next), crossHold(next), 4, next.kind);
}

/** Crossing the near lane it holds it while its body is in it (as a car turning across the road does). */
function holdNear(c: City, m: SandMover): void {
  if (!m.way?.linked || bayFor(c, m) === null) return;
  const { at, a } = crossingOf(c, m);
  c.traffic.holdAcross(at, a, TURN_HOLD);
}

/** A works vehicle of the same site turning off the road just there, or about to (their ways cross at the road). */
function turningOff(c: City, m: SandMover): boolean {
  const st = sandOf(c);
  // At a road's dead end those coming drive straight off its end in their lane: the way out never crosses them.
  if (atRoadEnd(c, m.way!)) return false;
  // Joining the street well away from where the others turn off it (out of a works line by its street): their ways never meet.
  if (Math.hypot(m.way!.onAt.x - m.way!.offAt.x, m.way!.onAt.y - m.way!.offAt.y) > TURN_ROOM) return false;
  if (st.movers.some((o) => sameRoadSpot(c, o.site, m.site) && o.phase === 'in' && o.s < TURN_ROOM)) return true;
  const at = m.way!.offAt;
  for (const [uid, trip] of st.coming) {
    if (!sameRoadSpot(c, trip.site, m.site)) continue;
    const p = c.traffic.poseOf(uid);
    if (p && Math.hypot(p.x - at.x, p.y - at.y) < TURN_ROOM) return true;
  }
  return false;
}

/**
 * No car's body within reach of where its line ends (the car before it may not have driven off yet). Cars heading the
 * other way are in the other lanes: a pull-out across them waits for its gap there instead (kerbClear).
 */
function spotFree(c: City, m: SandMover): boolean {
  const line = m.line!;
  const n = line.xs.length - 1;
  const end = { x: line.xs[n]!, y: line.ys[n]!, a: line.hs[n]! };
  const cars = c.traffic.cars;
  const room = sizeOf(m.kind).len / 2 + sizeOf('bus').len / 2 + GAP;
  // In a convoy the stand-in of the one ahead holds the lane for both (its body is the one it follows).
  const mates = convoy(c, m) ? new Set(sandOf(c).movers.filter((o) => o.site === m.site && o.block >= 0).map((o) => o.block)) : null;
  for (let i = 0; i < cars.count; i++) {
    if (!cars.alive[i] || Math.hypot(cars.x[i]! - end.x, cars.y[i]! - end.y) >= room || mates?.has(cars.uid[i]!)) continue;
    if (Math.cos(cars.heading[i]! - end.a) > 0) return false;
  }
  return true;
}

/** At the end of its line in the lane: the stand-in goes and the vehicle is traffic again, to the gate. */
function joinTraffic(c: City, m: SandMover): void {
  const gate = worksGate(c);
  // A kerb pull-out's stand-in stands behind where it joins: it holds the cars until it is in (then its convoy's next).
  const kerb = kerbOut(c, m);
  if (m.block >= 0 && !kerb) { c.traffic.remove(m.block); m.block = -1; }
  // It rolls on at its speed into the lane (the sim takes its motion on, as after a played merge).
  const p = paramsOf(m.kind);
  const rear = rearOf(p, m.x, m.y, m.a);
  const rolling = { x: rear.x, y: rear.y, th: m.a, u: Math.max(MERGE_V, m.v), dir: 1 as const, delta: 0, a: 0 };
  const uid = gate === null ? -1 : c.traffic.spawn({ from: m.way!.leave, to: { gate }, kind: m.kind, tint: m.tint, value: 1, tag: SAND_TAG, pose: { x: m.x, y: m.y, a: m.a }, hold: STEP, mergeEnd: rolling });
  // Not in yet: it stands at the lane's edge, its stand-in holding the spot again (at a turning head too: see endClear).
  (globalThis as { __dbg?: (...a: unknown[]) => void }).__dbg?.('join', m.uid, uid);
  if (uid < 0) { m.v = 0; if (kerb && m.block < 0) m.block = c.traffic.block(behindJoin(m), TURN_HOLD, 4, m.kind); if (!kerb && (!atRoadEnd(c, m.way!) || atHead(c, m.way!)) && spotFree(c, m)) m.block = c.traffic.block(m.way!.leave, TURN_HOLD, 4, m.kind); return; }
  if (kerb && m.block >= 0) handOverHold(c, m);
  const st = sandOf(c);
  st.movers = st.movers.filter((o) => o !== m);
}

/** Every sand vehicle a step on. */
export function stepSand(c: City): void {
  const st = c.sand;
  if (!st) return;
  for (const m of [...st.movers]) {
    if (m.phase === 'in') stepIn(c, m);
    else if (m.phase === 'yard') stepYard(c, m);
    else if (m.phase === 'site') stepSite(c, m);
    else if (m.phase === 'back') stepBack(c, m);
    else stepOut(c, m);
  }
  c.sandView = undefined;
}

/** Inside a site: drawn above its picture. */
const INSIDE = new Set<SandMover['phase']>(['yard', 'site', 'back']);

/** What the view draws: every works vehicle, on the sand and inside its site (never hidden under a picture). */
export function sandView(c: City): readonly SandCarView[] {
  if (c.sandView) return c.sandView;
  const out = (c.sand?.movers ?? []).map((m): SandCarView => {
    const above = INSIDE.has(m.phase) ? drawnAbove(c, m.site) : undefined;
    return { uid: m.uid, kind: m.kind, tint: m.tint, x: m.x, y: m.y, a: m.a, x0: m.x0, y0: m.y0, a0: m.a0, speed: m.v, ...(above !== undefined ? { above } : {}), ...workOf(c, m) };
  });
  c.sandView = out;
  return out;
}

/** The way a site's vehicles take now (tests and the view's debugging). */
export const sandWayOf = (c: City, site: number): SandWay | null => wayTo(c, site);
