import { CELL, STEP } from '../../sim/constants';
import { GAME_PACE, PX_PER_M } from '../../sim/kinematics';
import { bodiesOverlap, bodyAt, sizeOf } from '../../sim/vehicleSize';
import { paramsOf, rearOf } from '../../sim/vehicle/params';
import type { Arrival } from '../../sim/trafficTypes';
import type { SandCarView } from '../../sim/types';
import { lotById, type City } from '../state';
import { capOn, pointsOf, poseOn, SAND_SPEED } from './sandLine';
import { SAND_TAG, SAND_UID, type SandLine, type SandMover, type SandWay, type WorksTrip } from './sandTypes';
import { laneAt, lineIn, lineOut, LEAD, LEAD_IN, sandOf, wayTo, worksGate } from './sandWay';
import { wearLine } from './tracks';
import { aheadClear, drawnAbove, joinFree, joinStop, lineIn as yardIn, lineOut as yardOut, standFor, yardOf, type Yard } from './siteYard';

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
/** Px ahead a driver on the sand looks for another vehicle crossing its way, and in steps of. */
const PROBE = 60;
const PROBE_STEP = 6;
/** Seconds of clock a vehicle stands at its stand at least (about half an hour), however late it came. */
const AT_STAND = 2.5;
/** Px of clearance two bodies keep in a yard (bodiesOverlap's slack: negative keeps them apart). */
const YARD_SLACK = -1;
/** Px from a site's gate on the sand within which the yard's clearance holds. */
const GATE_REACH = 40;
/** px/s at least a vehicle rolls on at as it joins the lane. */
const MERGE_V = 4;
/** Px past its line's end it would roll to a stop: it joins the lane moving. */
const ROLL_ON = 30;
/** Px from where it turns off within which a vehicle turning off keeps the edge busy for one turning on. */
const TURN_ROOM = 90;

/** Seconds of clock a bus stands at the port's gate dropping its crew or picking them up (about a quarter hour). */
const DROP_S = 1.2;
/** Px from the port's gate within which a bus's line passes close enough to stop there. */
const DROP_REACH = 70;

/** The port works' gate (the middle of its south fence), or null once it is open or where there is none. */
function portGate(c: City): { x: number; y: number } | null {
  const p = c.lots.find((l) => l.look === 'portworks');
  return p ? { x: (p.gx + p.w / 2) * CELL, y: (p.gy + p.h) * CELL } : null;
}

/** Where along a bus's line it stops by the port's gate (its crew walk in or out there): the nearest point, if near. */
function dropOn(c: City, m: SandMover, line: SandLine): number | undefined {
  const gate = portGate(c);
  if (m.kind !== 'bus' || !gate || lotById(c, m.site)?.look !== 'worksyard') return undefined;
  let best = -1, d = DROP_REACH;
  for (let k = 0; k < line.xs.length; k++) { const e = Math.hypot(line.xs[k]! - gate.x, line.ys[k]! - gate.y); if (e < d) { d = e; best = k; } }
  return best > 0 ? (best / (line.xs.length - 1)) * line.len : undefined;
}

/**
 * The part of a line its wheels wear into a track: the whole way, but a works-yard way only as far as the port's gate
 * (the lorries' one straight track stays the street the player is shown; the yard's short spur is driven, not worn).
 */
function wornPart(c: City, m: SandMover, line: SandLine): { x: number; y: number }[] {
  const pts = pointsOf(line);
  const gate = portGate(c);
  if (!gate || lotById(c, m.site)?.look !== 'worksyard') return pts;
  let best = 0;
  pts.forEach((p, i) => { if (Math.hypot(p.x - gate.x, p.y - gate.y) < Math.hypot(pts[best]!.x - gate.x, pts[best]!.y - gate.y)) best = i; });
  const toward = m.phase === 'in' ? pts.slice(0, best + 1) : pts.slice(best);
  return toward;
}

/** Where it may roll to: short of its stop at the port's gate until its crew are off (or on), then `stopAt`. */
function pastDrop(c: City, m: SandMover, stopAt: number): number {
  if (m.drop === undefined) return stopAt;
  if (m.s < m.drop - 0.5) return Math.min(stopAt, m.drop);
  m.dropUntil ??= c.clock + DROP_S;
  if (c.clock < m.dropUntil) return m.s;
  m.drop = undefined;
  m.dropUntil = undefined;
  return stopAt;
}

/** Today's works trip goes on the road at the gate; false when the gate has no room yet (it tries again). */
export function sendIn(c: City, trip: WorksTrip): boolean {
  const way = wayTo(c, trip.site);
  const gate = worksGate(c);
  if (!way || gate === null) return true;
  const uid = c.traffic.spawn({ from: { gate }, to: way.arrive, kind: trip.kind, tint: trip.tint, value: 1, tag: SAND_TAG });
  if (uid < 0) return false;
  sandOf(c).coming.set(uid, trip);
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
  const clear = st.movers.every((o) => o.phase !== 'in' || o.site !== trip.site || Math.abs(o.s - s) > sizeOf(o.kind).len + sizeOf(trip.kind).len);
  if (!clear) return false;
  poseOn(line, s, SEEN);
  const id = st.nextId++;
  st.movers.push({
    id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'in', line, s, v: s < line.len ? capOn(line, s) : 0,
    x: SEEN.x, y: SEEN.y, a: SEEN.a, x0: SEEN.x, y0: SEEN.y, a0: SEEN.a, leaveAt: trip.leave, block: -1, way, stand: -1, workAt: Infinity,
  });
  const m = st.movers[st.movers.length - 1]!;
  const drop = dropOn(c, m, line);
  if (drop !== undefined && drop > s) m.drop = drop;
  if (s >= line.len) enterYard(c, m);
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
  const way = trip ? wayTo(c, trip.site) : null;
  if (!trip || !way || !pose) return true;
  const id = st.nextId++;
  // On the sand or off its street, the same: it turns off, holding the lane, and drives to the site's gate.
  const line = lineIn(way, pose);
  st.movers.push({
    id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'in', line, s: 0, v: Math.max(0, pose.v ?? 0),
    x: pose.x, y: pose.y, a: pose.a, x0: pose.x, y0: pose.y, a0: pose.a, leaveAt: trip.leave,
    block: c.traffic.block(way.arrive, TURN_HOLD, 4, trip.kind), way, stand: -1, workAt: Infinity,
  });
  const m = st.movers[st.movers.length - 1]!;
  m.drop = dropOn(c, m, line);
  return true;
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

/** Px of free line ahead of a mover on the sand: to the back of the next vehicle on the same way (the yard uses bodies). */
function roomAhead(c: City, m: SandMover): number {
  let room = Infinity;
  const half = sizeOf(m.kind).len / 2;
  const mine = wayKind(m);
  if (!mine) return room;
  for (const o of sandOf(c).movers) {
    if (o === m || o.site !== m.site || wayKind(o) !== mine) continue;
    // Ways in all end at the site's gate (measured back from it); ways out all start there.
    const d = mine === 'in' ? (m.line!.len - m.s) - (o.line!.len - o.s) : o.s - m.s;
    if (d > 0) room = Math.min(room, d - half - sizeOf(o.kind).len / 2 - GAP);
  }
  return room;
}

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
    // In a yard and its gate vehicles pass close by: they keep a px clear, not just short of touching.
    const slack = byGate(m) || byGate(o) ? YARD_SLACK : GAP / 2;
    const d = touchAlong(m, bodyAt(o.kind, o.x, o.y, o.a), slack);
    if (d === Infinity) continue;
    // Both in each other's way: the one the other is already in front of (it would touch it sooner) waits.
    const back = touchAlong(o, bodyAt(m.kind, m.x, m.y, m.a), slack);
    if (back < d || (back === d && m.id < o.id)) continue;
    room = Math.min(room, Math.max(0, d - PROBE_STEP - GAP / 2));
  }
  return room;
}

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
  m.s = Math.min(stopAt, line.len, m.s + m.v * STEP);
  poseOn(line, m.s, SEEN);
  m.x = SEEN.x; m.y = SEEN.y; m.a = SEEN.a;
}

/** Once its body is off the lane the stand-in that held it goes. */
function freeLane(c: City, m: SandMover): void {
  if (m.block >= 0 && m.s > LEAD_IN + sizeOf(m.kind).len * 0.75) { c.traffic.remove(m.block); m.block = -1; }
}

/** In: over the sand to the site's gate, where it drives inside (hidden for its stay); its wheels wear the track. */
function stepIn(c: City, m: SandMover): void {
  roll(c, m, crossingOut(c, m) ? m.s : pastDrop(c, m, m.line!.len));
  freeLane(c, m);
  if (m.s < m.line!.len - 0.5 || !standFree(c, m)) return;
  wearLine(c, wornPart(c, m, m.line!));
  count(c, m.kind);
  if (m.block >= 0) { c.traffic.remove(m.block); m.block = -1; }
  enterYard(c, m);
}

/** The site's yard, its gate where the vehicle's way ends. */
const yardFor = (c: City, m: SandMover): Yard | null => {
  const way = m.way ?? wayTo(c, m.site);
  return yardOf(c, m.site, way?.sand[way.sand.length - 1] ?? { x: m.x, y: m.y });
};

/** Into a site on its street: one just turning out of its gate crosses where it would turn in (it waits in its lane). */
const crossingOut = (c: City, m: SandMover): boolean =>
  m.way?.linked === true && m.s < 1 && sandOf(c).movers.some((o) => o.site === m.site && o.phase === 'edge');

/** Is a stand free for it inside its site (else it waits at the gate, seen, until one is)? */
function standFree(c: City, m: SandMover): boolean {
  const y = yardFor(c, m);
  return !y || standFor(c, m, y) >= 0;
}

/** Through the site's gate round the loop to a free stand (a bus to the bay, a lorry to a stand by the stacks). */
function enterYard(c: City, m: SandMover): void {
  const y = yardFor(c, m);
  const i = y ? standFor(c, m, y) : -1;
  const stand = y?.stands[i];
  // Every stand taken: it waits at the gate on its way in, seen (it goes in once one frees).
  if (y && !stand) return;
  // A site too small for a loop: it stands at its gate, seen, and leaves from there.
  if (!y || !stand) { Object.assign(m, { phase: 'site', stand: -1, v: 0 }); return; }
  Object.assign(m, { phase: 'yard', line: facing(yardIn(y, { x: m.x, y: m.y }, stand), m.a), s: 0, stand: i });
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

/** Round the loop to its stand; there it stands and works until its hour (a while at least, however late it came). */
function stepYard(c: City, m: SandMover): void {
  roll(c, m, m.line!.len);
  if (m.s < m.line!.len - 0.5) return;
  m.phase = 'site';
  m.v = 0;
  m.leaveAt = Math.max(m.leaveAt, c.clock + AT_STAND);
}

/** Someone just out of the site's gate (waiting there for its gap): the next one stops a length short of it. */
const gateBusy = (c: City, m: SandMover): boolean =>
  sandOf(c).movers.some((o) => o !== m && o.site === m.site && (o.phase === 'out' || o.phase === 'edge') && o.s < sizeOf(o.kind).len + GAP * 2);

/** Where a vehicle leaving may roll to: its line's end, or short of the lanes' join while another holds it. */
function backStop(c: City, m: SandMover): number {
  const y = yardFor(c, m);
  const stand = y?.stands[m.stand];
  if (!y || !stand) return m.line!.len;
  const stop = joinStop(y, stand, sizeOf(m.kind).len);
  const end = m.line!.len - (gateBusy(c, m) ? sizeOf(m.kind).len + GAP * 2 : 0);
  return m.s > stop + 0.5 || joinFree(c, m, y) ? Math.max(m.s, end) : stop;
}

/** From its stand round the loop to the gate, at its hour; then out over the sand. */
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
  st.workers += kind === 'bus' ? c.def.growth?.works.routine.seats ?? 0 : 1;
}

/** At its stand until its hour; then, once nobody stands ahead of it in its lane, forward round the loop to the gate. */
function stepSite(c: City, m: SandMover): void {
  if (c.clock < m.leaveAt) return;
  const y = yardFor(c, m);
  const stand = y && m.stand >= 0 ? y.stands[m.stand] : undefined;
  if (!y || !stand) { leaveSite(c, m); return; }
  if (!aheadClear(c, m, y)) return;
  Object.assign(m, { phase: 'back', line: facing(yardOut(y, stand), m.a), s: 0, v: 0 });
}

/** Out of the site's gate over the sand (or the few metres to its street), when nobody is just out ahead of it. */
function leaveSite(c: City, m: SandMover): void {
  const way = wayTo(c, m.site) ?? m.way;
  if (!way) return;
  const lane = c.traffic.entryPose({ from: way.leave, to: { gate: worksGate(c) ?? -1 }, kind: m.kind, value: 1, tag: SAND_TAG });
  const to = lane ?? { x: way.onAt.x, y: way.onAt.y, a: 0 };
  const line = lineOut(way, to);
  // Nobody just out of the gate ahead of it (the way in keeps to its own side of the gate and the track).
  const busy = sandOf(c).movers.some((o) => o.site === m.site && o.phase === 'out' && o.s < sizeOf(o.kind).len + GAP * 2);
  if (busy) return;
  Object.assign(m, { phase: 'out', line, s: 0, v: 0, way, drop: dropOn(c, m, line) });
  poseOn(line, 0, SEEN);
  m.x = m.x0 = SEEN.x; m.y = m.y0 = SEEN.y; m.a = m.a0 = SEEN.a;
}

/** Out: over the sand to the road's edge; with the lane clear it drives on, holds the lane and turns on; else it waits. */
function stepOut(c: City, m: SandMover): void {
  const line = m.line!;
  // Out of a site on its street it waits in its gate (the road's edge is a few metres on, where those turning in pass).
  const edge = m.way?.linked ? 0 : Math.max(0, line.len - LEAD - sizeOf(m.kind).len);
  if (m.phase === 'out') {
    const near = m.s >= edge - Math.max(4, (m.v * m.v) / (2 * BRAKE * 0.6) + m.v * STEP);
    const turning = near && sandOf(c).movers.some((o) => o !== m && o.site === m.site && o.phase === 'edge');
    const go = near && !turning && atEdgeClear(c, m);
    if (!go) { roll(c, m, pastDrop(c, m, edge)); return; }
    m.phase = 'edge';
    wearLine(c, wornPart(c, m, line));
    m.block = c.traffic.block(m.way!.leave, TURN_HOLD, 4, m.kind);
  }
  roll(c, m, line.len + ROLL_ON);
  if (m.s < line.len - 0.5) return;
  joinTraffic(c, m);
}

/** Is the lane clear enough to turn onto it: nobody coming, nobody standing where it joins, nobody turning off there? */
function atEdgeClear(c: City, m: SandMover): boolean {
  const way = m.way!;
  return spotFree(c, m) && !turningOff(c, m) && c.traffic.laneClear(way.leave, m.a, 120, 20, LANE_GAP);
}

/** A works vehicle of the same site turning off the road just there, or about to (their ways cross at the road). */
function turningOff(c: City, m: SandMover): boolean {
  const st = sandOf(c);
  if (st.movers.some((o) => o.site === m.site && o.phase === 'in' && o.s < TURN_ROOM)) return true;
  const at = m.way!.offAt;
  for (const [uid, trip] of st.coming) {
    if (trip.site !== m.site) continue;
    const p = c.traffic.poseOf(uid);
    if (p && Math.hypot(p.x - at.x, p.y - at.y) < TURN_ROOM) return true;
  }
  return false;
}

/** No car's body within reach of where its line ends (the car before it may not have driven off yet). */
function spotFree(c: City, m: SandMover): boolean {
  const line = m.line!;
  const end = { x: line.xs[line.xs.length - 1]!, y: line.ys[line.ys.length - 1]! };
  const cars = c.traffic.cars;
  const room = sizeOf(m.kind).len / 2 + sizeOf('bus').len / 2 + GAP;
  for (let i = 0; i < cars.count; i++) if (cars.alive[i] && Math.hypot(cars.x[i]! - end.x, cars.y[i]! - end.y) < room) return false;
  return true;
}

/** At the end of its line in the lane: the stand-in goes and the vehicle is traffic again, to the gate. */
function joinTraffic(c: City, m: SandMover): void {
  const gate = worksGate(c);
  if (m.block >= 0) { c.traffic.remove(m.block); m.block = -1; }
  // It rolls on at its speed into the lane (the sim takes its motion on, as after a played merge).
  const p = paramsOf(m.kind);
  const rear = rearOf(p, m.x, m.y, m.a);
  const rolling = { x: rear.x, y: rear.y, th: m.a, u: Math.max(MERGE_V, m.v), dir: 1 as const, delta: 0, a: 0 };
  const uid = gate === null ? -1 : c.traffic.spawn({ from: m.way!.leave, to: { gate }, kind: m.kind, tint: m.tint, value: 1, tag: SAND_TAG, pose: { x: m.x, y: m.y, a: m.a }, hold: STEP, mergeEnd: rolling });
  if (uid < 0) { m.v = 0; if (spotFree(c, m)) m.block = c.traffic.block(m.way!.leave, TURN_HOLD, 4, m.kind); return; }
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
    return { uid: m.uid, kind: m.kind, tint: m.tint, x: m.x, y: m.y, a: m.a, x0: m.x0, y0: m.y0, a0: m.a0, speed: m.v, ...(above !== undefined ? { above } : {}) };
  });
  c.sandView = out;
  return out;
}

/** The way a site's vehicles take now (tests and the view's debugging). */
export const sandWayOf = (c: City, site: number): SandWay | null => wayTo(c, site);
