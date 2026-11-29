import { STEP } from '../../sim/constants';
import { GAME_PACE, PX_PER_M } from '../../sim/kinematics';
import { bodiesOverlap, bodyAt, sizeOf } from '../../sim/vehicleSize';
import { paramsOf, rearOf } from '../../sim/vehicle/params';
import type { Arrival } from '../../sim/trafficTypes';
import type { SandCarView } from '../../sim/types';
import type { City } from '../state';
import { capOn, pointsOf, poseOn, SAND_SPEED } from './sandLine';
import { SAND_TAG, SAND_UID, type SandMover, type SandWay, type WorksTrip } from './sandTypes';
import { laneAt, lineIn, lineOut, LEAD, LEAD_IN, sandOf, wayTo, worksGate } from './sandWay';
import { wearLine } from './tracks';
import { drawnAbove, moveLine, standFor, yardLine, yardOf } from './siteYard';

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
/** px/s at least a vehicle rolls on at as it joins the lane. */
const MERGE_V = 4;
/** Px past its line's end it would roll to a stop: it joins the lane moving. */
const ROLL_ON = 30;
/** Px from the site's gate a vehicle turning in keeps the gate busy. */
const GATE_CLEAR = 45;
/** Px from where it turns off within which a vehicle turning off keeps the edge busy for one turning on. */
const TURN_ROOM = 90;
/** Seconds of clock a lorry stays at least before it moves to another work spot. */
const WORK_MOVE = 1.5;
/** Seconds a vehicle in a yard waits for another before it edges on. */
const YARD_PATIENCE = 3;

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
  if (s < line.len && !clear) return false;
  poseOn(line, s, SEEN);
  const id = st.nextId++;
  st.movers.push({
    id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'in', line, s, v: s < line.len ? capOn(line, s) : 0,
    x: SEEN.x, y: SEEN.y, a: SEEN.a, x0: SEEN.x, y0: SEEN.y, a0: SEEN.a, leaveAt: trip.leave, block: -1, way, stand: -1, workAt: Infinity,
  });
  if (s >= line.len) enterYard(c, st.movers[st.movers.length - 1]!);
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
  // A site on its street: the vehicle turns in at its gate and is inside (no sand to cross, no lane held).
  if (way.linked) {
    count(c, trip.kind);
    const m: SandMover = { id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'site', line: null, s: 0, v: 0, x: pose.x, y: pose.y, a: pose.a, x0: pose.x, y0: pose.y, a0: pose.a, leaveAt: trip.leave, block: -1, way, stand: -1, workAt: Infinity };
    st.movers.push(m);
    enterYard(c, m);
    return true;
  }
  const line = lineIn(way, pose);
  st.movers.push({
    id, uid: SAND_UID + id, kind: trip.kind, tint: trip.tint, site: trip.site, phase: 'in', line, s: 0, v: Math.max(0, pose.v ?? 0),
    x: pose.x, y: pose.y, a: pose.a, x0: pose.x, y0: pose.y, a0: pose.a, leaveAt: trip.leave,
    block: c.traffic.block(way.arrive, TURN_HOLD, 4, trip.kind), way, stand: -1, workAt: Infinity,
  });
  return true;
}

/** A works vehicle that gave up on the road leaves the map; its trip is not made. */
export function sandGaveUp(c: City, a: Arrival): boolean {
  if (a.tag !== SAND_TAG) return false;
  sandOf(c).coming.delete(a.uid);
  c.traffic.remove(a.uid);
  return true;
}

/** Px of free line ahead of a mover: to the back of the next vehicle on the same line and way. */
function roomAhead(c: City, m: SandMover): number {
  let room = Infinity;
  const half = sizeOf(m.kind).len / 2;
  for (const o of sandOf(c).movers) {
    if (o === m || o.site !== m.site || o.phase === 'site' || (o.phase === 'in') !== (m.phase === 'in')) continue;
    const d = o.s - m.s;
    if (d > 0) room = Math.min(room, d - half - sizeOf(o.kind).len / 2 - GAP);
  }
  return room;
}

/** The first px along m's line (within PROBE) where its body would touch `body`, or Infinity. */
function touchAlong(m: SandMover, body: ReturnType<typeof bodyAt>): number {
  const line = m.line;
  if (!line) return Infinity;
  const at = { x: 0, y: 0, a: 0 };
  for (let d = PROBE_STEP; d <= PROBE && m.s + d <= line.len; d += PROBE_STEP) {
    poseOn(line, m.s + d, at);
    if (bodiesOverlap(bodyAt(m.kind, at.x, at.y, at.a), body, GAP / 2)) return d;
  }
  return Infinity;
}

/**
 * Px along its line before its body would touch another vehicle on the sand (one on another way, crossing it). When
 * both would touch the other, the older trip goes on and the newer waits; one that would run into a vehicle standing
 * or crossing in front of it always waits.
 */
function roomCrossing(c: City, m: SandMover): number {
  const own = sizeOf(m.kind);
  let room = Infinity;
  for (const o of sandOf(c).movers) {
    if (o === m || o.phase === 'site' || Math.hypot(o.x - m.x, o.y - m.y) > PROBE + own.len * 2) continue;
    const d = touchAlong(m, bodyAt(o.kind, o.x, o.y, o.a));
    if (d === Infinity) continue;
    const mutual = touchAlong(o, bodyAt(m.kind, m.x, m.y, m.a)) < Infinity;
    if (mutual && m.id < o.id) continue;
    room = Math.min(room, Math.max(0, d - PROBE_STEP - GAP / 2));
  }
  return room;
}

/** The speed it may have now: the sand's, the corner's, the room ahead's, and a stop at the line's end. */
function speedFor(c: City, m: SandMover, stopAt: number): number {
  const line = m.line!;
  // Inside the yard nobody waits for ever: one that has stood a few seconds edges on (the others make way).
  const yard = (m.phase === 'yard' || m.phase === 'back') && (m.stall ?? 0) > YARD_PATIENCE;
  const ahead = yard ? Infinity : Math.max(0, Math.min(roomAhead(c, m), roomCrossing(c, m)));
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
  roll(c, m, m.line!.len);
  freeLane(c, m);
  if (m.s < m.line!.len - 0.5 || !standFree(c, m)) return;
  wearLine(c, pointsOf(m.line!));
  count(c, m.kind);
  if (m.block >= 0) { c.traffic.remove(m.block); m.block = -1; }
  enterYard(c, m);
}

/** Is a stand free for it inside its site (else it waits at the gate, seen, until one is)? */
function standFree(c: City, m: SandMover): boolean {
  const y = yardOf(c, m.site, { x: m.x, y: m.y });
  return !y || standFor(c, m, y) >= 0;
}

/** Through the site's gate along its way to a free stand (a bus to the bay, a lorry to a stand by the stacks). */
function enterYard(c: City, m: SandMover): void {
  const y = yardOf(c, m.site, { x: m.x, y: m.y });
  const i = y ? standFor(c, m, y) : -1;
  // Nowhere free: it waits just inside the gate, seen (the stand nearest it frees soon).
  const stand = y ? y.stands[i >= 0 ? i : 0] : undefined;
  m.stand = i;
  // On its street with every stand taken: it drops its crew at the gate and drives on (seen on the road, never hidden).
  if (i < 0 && m.way?.linked) { m.leaveAt = c.clock; leaveSite(c, m); return; }
  if (!y || !stand) { m.phase = 'site'; return; }
  Object.assign(m, { phase: 'yard', line: yardLine(y, { x: m.x, y: m.y }, i >= 0 ? stand : { at: y.inside, a: stand.a, bus: stand.bus }, m.kind, false), s: 0 });
}

/** Along the yard to its stand; there it stands (a lorry moves to another work spot later in its stay). */
function stepYard(c: City, m: SandMover): void {
  roll(c, m, m.line!.len);
  if (m.s < m.line!.len - 0.5) return;
  m.phase = 'site';
  m.v = 0;
  if (m.kind !== 'bus' && m.workAt === Infinity && m.leaveAt - c.clock > WORK_MOVE * 2) m.workAt = c.clock + (m.leaveAt - c.clock) / 2;
}

/** A lorry's next work spot: from its stand to a free one, during its stay. */
function workMove(c: City, m: SandMover): boolean {
  if (c.clock < m.workAt || m.stand < 0) return false;
  m.workAt = -1;
  const y = yardOf(c, m.site, { x: m.x, y: m.y });
  const i = y ? standFor(c, m, y, m.stand) : -1;
  if (!y || i < 0) return false;
  const line = moveLine(y, y.stands[m.stand]!, y.stands[i]!, m.kind);
  Object.assign(m, { phase: 'yard', line, s: 0, stand: i });
  return true;
}

/** From its stand back to the gate, at its hour; then out as before. */
function stepBack(c: City, m: SandMover): void {
  roll(c, m, m.line!.len);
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

/** A site on its street: out of its gate into the lane like a car leaving a driveway (it waits for room). */
function outOfGate(c: City, m: SandMover, way: SandWay): void {
  const gate = worksGate(c);
  const uid = gate === null ? -1 : c.traffic.spawn({ from: way.leave, to: { gate }, kind: m.kind, tint: m.tint, value: 1, tag: SAND_TAG });
  if (uid < 0 && gate !== null) return;
  const st = sandOf(c);
  st.movers = st.movers.filter((o) => o !== m);
}

/** At its stand: a lorry's work move, then at its hour back to the gate along the yard. */
function stepSite(c: City, m: SandMover): void {
  if (c.clock < m.leaveAt) { workMove(c, m); return; }
  const way = wayTo(c, m.site) ?? m.way;
  const y = yardOf(c, m.site, way?.sand[way.sand.length - 1] ?? { x: m.x, y: m.y });
  const stand = y && m.stand >= 0 ? y.stands[m.stand] : undefined;
  const to = way && !way.linked ? way.sand[way.sand.length - 1] : undefined;
  if (y && stand && to) { Object.assign(m, { phase: 'back', line: yardLine(y, to, stand, m.kind, true), s: 0, v: 0 }); return; }
  leaveSite(c, m);
}

/** Out of the site's gate, when nobody is just behind its gate on the way out. */
function leaveSite(c: City, m: SandMover): void {
  const way = wayTo(c, m.site) ?? m.way;
  if (!way) return;
  if (way.linked) { outOfGate(c, m, way); return; }
  const lane = c.traffic.entryPose({ from: way.leave, to: { gate: worksGate(c) ?? -1 }, kind: m.kind, value: 1, tag: SAND_TAG });
  const to = lane ?? { x: way.onAt.x, y: way.onAt.y, a: 0 };
  const line = lineOut(way, to);
  // Nobody just out of the gate ahead of it, and nobody just turning in (the two ways meet at the gate).
  // One already in the gate on its way out (from its stand) goes first: those coming in wait for it.
  const inGate = m.phase === 'back';
  const busy = sandOf(c).movers.some((o) => o.site === m.site && ((o.phase === 'out' && o.s < sizeOf(o.kind).len + GAP * 2)
    || (!inGate && o.phase === 'in' && o.line !== null && o.line.len - o.s < GATE_CLEAR)));
  if (busy) return;
  Object.assign(m, { phase: 'out', line, s: 0, v: 0, way });
  poseOn(line, 0, SEEN);
  m.x = m.x0 = SEEN.x; m.y = m.y0 = SEEN.y; m.a = m.a0 = SEEN.a;
}

/** Out: over the sand to the road's edge; with the lane clear it drives on, holds the lane and turns on; else it waits. */
function stepOut(c: City, m: SandMover): void {
  const line = m.line!;
  const edge = Math.max(0, line.len - LEAD - sizeOf(m.kind).len);
  if (m.phase === 'out') {
    const near = m.s >= edge - Math.max(4, (m.v * m.v) / (2 * BRAKE * 0.6) + m.v * STEP);
    const turning = near && sandOf(c).movers.some((o) => o !== m && o.site === m.site && o.phase === 'edge');
    const go = near && !turning && atEdgeClear(c, m);
    if (!go) { roll(c, m, edge); return; }
    m.phase = 'edge';
    wearLine(c, pointsOf(line));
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
