import type { VehicleKind } from './types';
import type { Track } from './track';

/** The Traffic contract: cars on a network, one step at a time. */
import { gapAcross, holdAcross, laneClear, shutTurn, turningAt } from './crossing';
import { STEP } from './constants';
import { considerLane, think } from './drive';
import { feel, move, plan, pose, stopHere } from './motion';
import { drawStep, placeDrawn, resumeMerge } from './drawn';
import { FRAME_STRIDE, SUB } from './store';
import { Measure } from './measure';
import { entryPose, exists, firstLink, place, reachableFrom, reachableTo, setDest, standAt, turnBack } from './place';
import { relocate } from './relocate';
import { laneS } from './world';
import { startLinks } from './routes';
import { createRng } from './rng';
import { Routes } from './routes';
import { Services } from './services';
import { Sweeps } from './sweeps';
import { comingClear } from './sweepLead';
import { sizeOf } from './vehicleSize';
import { onTurnPaths } from './turnSweeps';
import { COURTESY_DEFAULT, brakeAsked } from './courtesy';
import type { MoveSweeps } from './trafficTypes';
import { stepSignals } from './signals';
import type { Sim } from './sim';
import { CarStore } from './store';
import { LANE_T } from './track';
import { CHANGE, TRUCK, isBus, kindIndex } from './tune';
import { buildWorld } from './world';
import type { Access, Arrival, LanePose, Network, SpawnRequest, Traffic } from './trafficTypes';

const HONK_KEEP = 8;
/** Seconds a car waiting to come out stays seen after it last asked (the city looks again about once a second). */
const WAITER_KEEP = 1.5;

function createSim(net: Network, seed: number, preserveCars: boolean): Sim {
  // The parts look the Sim up lazily, because they and the Sim hold each other.
  const box: { sim?: Sim } = {};
  const get = (): Sim => box.sim!;
  const sim: Sim = {
    world: buildWorld(net), cars: new CarStore(), rng: createRng(seed), time: 0, tick: 0, tollNow: 0, speed: 1, trucksAllowed: true, courtesy: COURTESY_DEFAULT, seed, firmness: new Map(), waiters: new Map(), claims: new WeakMap(), letWait: new Map(), lifted: new Map(), preserveCars,
    arrivals: [], gaveUp: [], honks: [], routes: new Routes(get), measure: new Measure(get), services: new Services(get), sweeps: new Sweeps(),
  };
  box.sim = sim;
  sim.routes.reset();
  return sim;
}

/** Resolve arrivals left over from the last step. A city car without a handoff stays where it stopped. */
function clearArrived(sim: Sim): void {
  const c = sim.cars;
  for (let i = 0; i < c.count; i++) {
    if (!c.alive[i] || !c.arrived[i]) continue;
    if (sim.preserveCars && c.tag[i]! >= 0) stopHere(sim, i);
    else c.drop(i);
  }
}

function stepCars(sim: Sim): void {
  const c = sim.cars;
  for (let i = 0; i < c.count; i++) {
    if (!c.alive[i] || !c.track[i]) continue;
    if (c.state[i]! >= 2 && c.until[i]! <= sim.time && !release(sim, i)) { c.drop(i); continue; }
    if (!feel(sim, i)) continue;
    if ((i + sim.tick) % CHANGE.every === 0) considerLane(sim, i);
  }
  for (let i = 0; i < c.count; i++) if (c.alive[i] && c.track[i]) think(sim, i);
  // Leaders first within a track, so a queue moves off together.
  for (const t of sim.world.tracks) {
    for (let i = t.head; i >= 0;) {
      const behind = c.behind[i]!;
      if (c.moved[i] !== sim.tick % 2) { c.moved[i] = sim.tick % 2; move(sim, i); }
      i = behind;
    }
  }
  for (let i = 0; i < c.count; i++) if (c.alive[i] && c.track[i]) { pose(sim, i); drawStep(sim, i); }
}

/** A car that pulled out of a space has held its lane long enough: it drives off. False: it was only standing there. */
function release(sim: Sim, i: number): boolean {
  const c = sim.cars;
  if (c.state[i] !== 4 || (c.destRoad[i]! < 0 && c.destNode[i]! < 0)) return false;
  c.state[i] = 0;
  const end = c.mergeEnd.get(i);
  if (end) { resumeMerge(c, i, end); c.mergeEnd.delete(i); }
  plan(sim, i, sim.world.links[c.track[i]!.link]!);
  return true;
}

/** An arrived car turns into its space: it stands where it stopped (as last drawn), holding the lane, then is gone. */
function parkIn(sim: Sim, uid: number, seconds: number): boolean {
  const c = sim.cars;
  const i = c.slotOf.get(uid);
  if (i === undefined || (seconds !== Infinity && c.track[i]?.kind !== LANE_T)) return false;
  c.revoke(i); // a right of way it held ahead is given back before its route is forgotten
  c.arrived[i] = 0;
  c.state[i] = 4;
  c.mergeEnd.delete(i);
  c.until[i] = sim.time + seconds;
  c.v[i] = 0;
  // No trip left, so it is gone when the hold ends; destLink stays, so it is drawn just where it stopped.
  c.destRoad[i] = c.destNode[i] = -1;
  c.opt[i] = null;
  c.blinker[i] = 0;
  return true;
}

function framesOf(sim: Sim, uid: number): Float64Array | null {
  const c = sim.cars;
  const i = c.slotOf.get(uid);
  if (i === undefined) return null;
  const out = new Float64Array((SUB + 1) * 3);
  for (let k = 0; k <= SUB; k++) for (let j = 0; j < 3; j++) out[k * 3 + j] = c.frames[(i * (SUB + 1) + k) * FRAME_STRIDE + j]!;
  return out;
}

function poseOf(sim: Sim, uid: number): LanePose | null {
  const c = sim.cars;
  const i = c.slotOf.get(uid);
  return i === undefined ? null : { x: c.x[i]!, y: c.y[i]!, a: c.heading[i]!, v: c.speed[i]!, acc: c.fa[i]!, delta: c.fdelta[i]! };
}

/** Where a pull-out spawn of `r` would stand, without making it. */
function poseFor(sim: Sim, req: SpawnRequest): LanePose | null {
  const kind = kindIndex(req.kind);
  if (!exists(sim, req.from) || !exists(sim, req.to) || 'gate' in req.from) return null;
  const r = { ...req, ...reachableTo(sim, req.from, req.to, req.value, kind) };
  const l = firstLink(sim, r.from, r.to, r.value, kind);
  return l ? entryPose(l, r.from, isBus(kind)) : null;
}

function step(sim: Sim): void {
  clearArrived(sim);
  sim.time += STEP;
  sim.tick++;
  stepSignals(sim);
  sim.services.tick();
  stepCars(sim);
  if (sim.tick % 10 === 0) sim.sweeps.prune(sim.time);
  sim.measure.tick(sim.tick);
  sim.routes.tick();
}

function spawn(sim: Sim, req: SpawnRequest): number {
  const kind = kindIndex(req.kind);
  if ((kind === TRUCK && !sim.trucksAllowed) || !exists(sim, req.from) || !exists(sim, req.to)) return -1;
  const r = { ...req, ...reachableTo(sim, req.from, req.to, req.value, kind) };
  const l = firstLink(sim, r.from, r.to, r.value, kind);
  if (!l) return -1;
  const c = sim.cars;
  const i = c.take(kind);
  if (i < 0) return -1;
  c.tint[i] = r.tint ?? 0;
  c.tag[i] = r.tag;
  c.value[i] = r.value;
  c.born[i] = sim.time;
  c.moved[i] = sim.tick % 2;
  setDest(sim, i, r.to);
  const hold = r.hold ?? 0;
  if (!place(sim, i, l, r.from, hold > 0, r.driver, r.mergeEnd?.u)) { c.drop(i); return -1; }
  if (hold > 0) {
    c.state[i] = 4;
    c.until[i] = sim.time + hold;
    if (r.mergeEnd?.dir === 1 && r.mergeEnd.u > 0) {
      // City departures are scheduled for the end of the tick about to run. Keep the join drawn until its last frame.
      c.until[i]! += STEP;
      c.mergeEnd.set(i, r.mergeEnd);
    }
  }
  if (r.pose) placeDrawn(sim, i, r.pose.x, r.pose.y, r.pose.a);
  if (l.road.toll) c.tolls[i]! += sim.tollNow;
  return c.uid[i]!;
}

/**
 * Slide from the pose drawn before a redirect to the pose drawn after it. The new pose is measured whole (with the
 * kerb swing toward the new place), so a swing that stays is not added twice: the car never jumps.
 */
/** Px of slide per px of offset to undo (smoothstep's steepest slope is 1.5 per unit). */
const SLIDE_PER_PX = 2;

function slideFromDrawn(sim: Sim, i: number, x: number, y: number): void {
  const c = sim.cars;
  c.offLen[i] = 0;
  pose(sim, i);
  // A long way to undo is undone over a longer stretch (slope under 1); slideFrom adds the model's own length.
  const off = Math.hypot(x - c.rx[i]!, y - c.ry[i]!);
  c.slideFrom(i, x, y, Math.max(CHANGE.length, off * SLIDE_PER_PX));
  pose(sim, i);
}

function redirect(sim: Sim, uid: number, want: Access): boolean {
  const c = sim.cars;
  const i = c.slotOf.get(uid);
  if (i === undefined || !exists(sim, want)) return false;
  const to = reachableFrom(sim, sim.world.links[c.link[i]!], want, c.value[i]!, c.kind[i]!) || !('road' in want) ? want : { road: want.road, s: want.s };
  const t = c.track[i]!;
  const x = c.rx[i]!, y = c.ry[i]!;
  setDest(sim, i, to);
  c.state[i] = 1;
  if (!c.arrived[i]) {
    // Its kerb swing toward the old place is undone smoothly, never in one step.
    if (t.kind === LANE_T && !c.granted[i]) plan(sim, i, sim.world.links[t.link]!);
    if (t.kind === LANE_T) slideFromDrawn(sim, i, x, y);
    return true;
  }
  const l = sim.world.links[t.link]!;
  if (l.node.kind === 'gate' && c.s[i]! > t.len - 3) return false;
  c.arrived[i] = 0;
  c.stuck[i] = 0;
  plan(sim, i, l);
  slideFromDrawn(sim, i, x, y);
  if (c.opt[i] || c.destLink[i]! >= 0 || turnBack(sim, i)) return true;
  c.arrived[i] = 1;
  return false;
}


function lift(sim: Sim, uid: number): boolean {
  const c = sim.cars;
  const i = c.slotOf.get(uid);
  const t = i === undefined ? null : c.track[i];
  if (i === undefined || !t) return false;
  // Remembered where it stood, so it can go back exactly there (sim.lifted).
  sim.lifted.set(uid, { t, s: c.s[i]!, link: c.link[i]!, kind: c.kind[i]!, state: c.state[i]!, until: c.until[i]!, tint: c.tint[i]! });
  c.drop(i);
  return true;
}

/** Back on its lane just where it stood (the body is still there, and a put-back elsewhere may find no room): its new uid, or -1. */
function settle(sim: Sim, uid: number, back: boolean): number {
  const at = sim.lifted.get(uid);
  sim.lifted.delete(uid);
  if (!back || !at) return -1;
  const c = sim.cars;
  const i = c.take(at.kind);
  if (i < 0) return -1;
  c.state[i] = at.state;
  c.until[i] = at.until;
  c.born[i] = sim.time;
  c.tint[i] = at.tint;
  c.insert(i, at.t, at.s);
  c.link[i] = at.link;
  pose(sim, i);
  return c.uid[i]!;
}

function block(sim: Sim, at: Access, seconds: number, state: 2 | 3 | 4, kind: VehicleKind = 'car'): number {
  if (!exists(sim, at)) return -1;
  const c = sim.cars;
  // The stand-in is as long as what stands there (a double-parked lorry blocks a lorry's length).
  const i = c.take(kindIndex(kind));
  if (i < 0) return -1;
  c.state[i] = state;
  c.until[i] = sim.time + seconds;
  c.born[i] = sim.time;
  c.tint[i] = sim.rng.int(6);
  // A car stopped in its lane is blocked just where it stands (a stand-in shifted along would let traffic through it).
  if (!(state === 4 && standExact(sim, i, at)) && !standAt(sim, i, at)) { c.drop(i); return -1; }
  return c.uid[i]!;
}

/** Stand car i at `at` itself in the outer lane, if nobody's body is there (cars coming brake for it). */
function standExact(sim: Sim, i: number, at: Access): boolean {
  if ('gate' in at) return false;
  const c = sim.cars;
  for (const { l } of startLinks(sim.world, at)) {
    const t = l.lanes[l.carLanes - 1]!;
    const s = laneS(l, at.s);
    if (s < c.half[i]! || s > t.len - c.half[i]!) continue;
    // Only a car standing right there keeps it out; one coming up behind (or already against it) must stop for it.
    let free = true;
    for (let q = t.head; q >= 0; q = c.behind[q]!) if (Math.abs(c.s[q]! - s) < 1 || (c.s[q]! > s && c.s[q]! - s - c.half[q]! - c.half[i]! < 0.5)) { free = false; break; }
    if (!free) continue;
    c.insert(i, t, s);
    c.link[i] = l.i;
    pose(sim, i);
    return true;
  }
  return false;
}

function clearAll(sim: Sim): void {
  sim.firmness.clear();
  sim.waiters.clear();
  const c = sim.cars;
  sim.sweeps.clear();
  for (let i = 0; i < c.count; i++) c.drop(i);
  sim.arrivals = [];
  sim.gaveUp = [];
  sim.honks = [];
  sim.services.park();
}

function carsOn(sim: Sim, road: number): number[] {
  const c = sim.cars;
  const out: number[] = [];
  for (const id of sim.world.roadById.get(road)?.links ?? []) {
    for (const t of sim.world.linkById.get(id)?.lanes ?? []) for (let i = t.head; i >= 0; i = c.behind[i]!) out.push(c.uid[i]!);
  }
  return out;
}

/** The sweeps with times from now and sizes by kind (the city's view). */
function sweepsOf(sim: Sim): MoveSweeps {
  return {
    put: (id, m, delay, kind, hold, next, ahead) => { const z = sizeOf(kind); sim.sweeps.put(id, m, sim.time + delay, z.len, z.wid, hold, next, ahead); },
    drop: (id) => sim.sweeps.drop(id),
    coming: (m, kind, self = -1) => { const z = sizeOf(kind); return comingClear(sim, m, z.len, z.wid, self); },
    hit: (m, delay, kind, self, hold, reserve) => { const z = sizeOf(kind); return sim.sweeps.hit(m, sim.time + delay, z.len, z.wid, self, hold, reserve); },
  };
}

/** `courtesy`: the city's share of drivers who let a waiting car out (src/sim/courtesy.ts). */
export function createTraffic(net: Network, seed: number, preserveCars = false, courtesy = COURTESY_DEFAULT): Traffic {
  const sim = createSim(net, seed, preserveCars);
  sim.courtesy = courtesy;
  const drain = (key: 'arrivals' | 'gaveUp'): Arrival[] => { const list = sim[key]; sim[key] = []; return list; };
  return {
    get cars() { return sim.cars; },
    get active() { return sim.cars.active; },
    setNetwork: (next) => { if (next !== sim.world.net) relocate(sim, buildWorld(next)); },
    setConditions: (k) => { sim.tollNow = k.tollNow; sim.speed = Math.max(0.2, k.speed); sim.trucksAllowed = k.trucksAllowed; if (k.courtesy !== undefined) sim.courtesy = k.courtesy; },
    spawn: (r) => spawn(sim, r),
    redirect: (uid, to) => redirect(sim, uid, to),
    remove: (uid) => { const i = sim.cars.slotOf.get(uid); if (i !== undefined) sim.cars.drop(i); },
    lift: (uid) => lift(sim, uid),
    settle: (uid, back) => settle(sim, uid, back),
    stop: (uid) => { const i = sim.cars.slotOf.get(uid); if (i !== undefined) stopHere(sim, i); },
    park: (uid, seconds) => parkIn(sim, uid, seconds),
    poseOf: (uid) => poseOf(sim, uid),
    framesOf: (uid) => framesOf(sim, uid),
    entryPose: (r) => poseFor(sim, r),
    block: (at, seconds, state, kind) => block(sim, at, seconds, state, kind),
    gapAcross: (at, heading, gap, waiter) => gapAcross(sim, at, heading, gap, waiter),
    waiting: (uid, at, heading, cross, waited, back = 0) => {
      sim.firmness.set(uid, brakeAsked(waited));
      if ('road' in at) sim.waiters.set(uid, { road: at.road, s: at.s, back, a: heading, cross, until: sim.time + WAITER_KEEP });
    },
    sweeps: sweepsOf(sim),
    holdAcross: (at, heading, seconds) => holdAcross(sim, at, heading, seconds),
    laneClear: (at, heading, back, ahead, seconds, waiter, waited) => laneClear(sim, at, heading, back, ahead, seconds, waiter, waited),
    turningAt: (at) => turningAt(sim, at),
    shutTurn: (at, seconds) => shutTurn(sim, at, seconds),
    setParked: (f) => { sim.parked = f; },
    // Every junction track: turns, and a roundabout's ring, entries and exits (nobody stands on them).
    onTurnPath: (b) => onTurnPaths(sim.world.nodes.flatMap((n) => (n.ring ? [...n.turns, ...n.ring.tracks] : n.turns)), b),
    addService: (r) => sim.services.add(r),
    removeService: (id) => sim.services.remove(id),
    serviceLap: (id) => sim.services.lap(id),
    estimate: (from, to, value) => sim.routes.estimate(from, to, value),
    step: () => step(sim),
    drainArrivals: () => drain('arrivals'),
    drainGaveUp: () => drain('gaveUp'),
    drainHonks: () => { const h = sim.honks.slice(0, HONK_KEEP); sim.honks = []; return h; },
    movements: (node) => sim.measure.movements(node),
    roadStats: (road) => sim.measure.roadStats(road),
    laneStats: (road) => sim.measure.laneStats(road),
    junctionStats: (node) => sim.measure.junction(node),
    carsOn: (road) => carsOn(sim, road),
    routeOf: (uid) => {
      const c = sim.cars, i = c.slotOf.get(uid);
      return i === undefined ? null : { tag: c.tag[i]!, seconds: sim.time - c.born[i]!, waited: c.waited[i]! };
    },
    startDay: (keepCars) => { if (!keepCars) clearAll(sim); sim.measure.startDay(); },
    endDay: (keepCars) => { sim.measure.endDay(); if (!keepCars) clearAll(sim); },
  };
}

