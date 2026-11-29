/** Ways through a junction: turns, lane rules, conflict tables, signal phases. */
import { angleDiff, curve, dist, lineLength } from './geom';
import { kindOf, laneRange } from './laneUse';
import { capsOf, lowestCap } from './trackCaps';
import { blendTurn, cornerTurn, laneShift } from './vehicle/turns';
import { curveCap, ROAD_R, ROAD_SHARE } from './vehicle/shift';
import type { Pt } from './types';
import { phaseArms } from './netCore';
import { ROADS } from './constants';
import { TURN_T, Track, type Conflict } from './track';
import { IDM } from './tune';
import { sweepPairs, type SweepPair } from './turnSweeps';
import { CURVE_PLAN } from './drive';
import { buildRing } from './ringBuild';
import { pathOf, poseAlong } from './drivePath';
import { A_LAT_PLAYED, R_MIN, REVERSE_PLAYED } from './kinematics';
import { turnRound } from './turnRound';
import { isHead } from './turningHead';
import { addTrack, type LinkRt, type NodeRt, type OutOpt, type World } from './world';

const SHARP = 2.1;
const SIDE = 0.5;
const WORKS_SLOW = 0.5;

export const exitHeading = (l: LinkRt): number => l.lanes[0]!.h0;

function makeOpts(n: NodeRt, l: LinkRt): OutOpt[] {
  const make = (to: LinkRt, uTurn: boolean): OutOpt => ({
    key: `${l.link.id}>${to.link.id}`, from: l, to, turn: uTurn ? -Math.PI : angleDiff(l.lanes[0]!.h1, exitHeading(to)), uTurn,
    lo: 0, hi: l.carLanes - 1, conn: l.lanes.map(() => null), delay: 0, exitArm: -1,
  });
  const ahead = n.outs.filter((o) => o.road.id !== l.road.id);
  const back = n.outs.filter((o) => o.road.id === l.road.id);
  let opts = ahead.map((o) => make(o, false));
  if (n.j.ramp) opts = opts.filter((o) => Math.abs(o.turn) < SHARP);
  if (opts.length === 0 || n.kind === 'ring') opts.push(...back.map((o) => make(o, true)));
  return opts.sort((p, q) => p.turn - q.turn || p.to.link.id - q.to.link.id);
}

/** Which lanes drivers use for each turn (the one rule in laneUse.ts, which the painted lane arrows read too). */
function laneRules(l: LinkRt, opts: readonly OutOpt[], n: NodeRt): void {
  const lanes = l.carLanes;
  // A lane drop: drivers move out of the lanes that end before the join (the kerb lanes), as at a real merge taper.
  for (const o of opts) if (dropsLanes(n, l, o)) { o.lo = 0; o.hi = o.to.carLanes - 1; }
  if (lanes === 1 || opts.length === 1) return;
  const offered = new Set(opts.map((o) => kindOf(o.turn)));
  for (const o of opts) {
    if (n.j.ramp) {
      if (o.to.road.flyover) o.lo = lanes - 1;
      continue;
    }
    [o.lo, o.hi] = laneRange(kindOf(o.turn), lanes, offered);
  }
}

/** The lane a turn from lane i comes out in. */
function outLane(o: OutOpt, i: number): number {
  const n = o.from.lanes.length, m = o.to.carLanes;
  if (o.to.road.flyover) return 0;
  if (o.from.road.flyover) return m - 1;
  if (o.from.road.busLane && i >= o.from.carLanes) return o.to.lanes.length - 1;
  if (o.turn > SIDE) return Math.max(0, m - Math.max(1, Math.min(n, o.from.carLanes) - i));
  return Math.min(i, m - 1);
}

/** Heading change (rad) under which a way through is driven straight on (a quintic jog where the lanes don't line up). */
const STRAIGHT_ON = 0.08;
/** Heading change (rad) under which two lane ends are joined by a blend (a ramp's diverge), not a corner turn. */
const BLEND = 0.3;
/** Px between a road turn's points: its curvature is what the drawn car steers by. */
const TURN_STEP = 1;

/**
 * The line of a road turn from the end of lane a to the start of lane b (docs/inkroad-vehicle-model.md "Reference
 * paths"): clothoid, arc, clothoid at the road radius where the corner allows, else the widest that fits; straight on,
 * a quintic jog. With the px each lane would have to give up for the full radius (buildWorld trims them).
 */
export function turnLine(a: Track, b: Track): { readonly pts: readonly Pt[]; readonly trimIn: number; readonly trimOut: number } | null {
  const p0 = { x: a.xs[a.n]!, y: a.ys[a.n]!, th: a.h1 }, p1 = { x: b.xs[0]!, y: b.ys[0]!, th: b.h0 };
  const dx = p1.x - p0.x, dy = p1.y - p0.y;
  if (Math.abs(angleDiff(p0.th, p1.th)) < STRAIGHT_ON) {
    const along = dx * Math.cos(p0.th) + dy * Math.sin(p0.th), side = -dx * Math.sin(p0.th) + dy * Math.cos(p0.th);
    if (along < 1) return null;
    return { pts: laneShift(p0, along, side, 0), trimIn: 0, trimOut: 0 };
  }
  // Lanes that nearly line up (a ramp peeling off its road): a gentle blend, never a tight corner at road speed.
  if (Math.abs(angleDiff(p0.th, p1.th)) < BLEND) { const b = blendTurn(p0, p1, 0); if (b) return { pts: b, trimIn: 0, trimOut: 0 }; }
  const c = cornerTurn(p0, p1, ROAD_R, 0, ROAD_SHARE);
  return c ? { pts: c.pts, trimIn: c.trimIn, trimOut: c.trimOut } : null;
}

/** A turn's speed: the roads' own, under its curve and steering caps (slower through works). */
function capTurn(t: Track, o: OutOpt, works: boolean): void {
  const through = Math.min(o.from.link.freeSpeed, o.to.link.freeSpeed) * (works ? WORKS_SLOW : 1);
  t.caps = capsOf(t, through);
  t.vmax = lowestCap(t.caps, through);
}

/** Px between a turn-round track's points: far under a sim step's walk at walking pace, so the drawn glide (heading vs chord) follows the arcs. */
const ROUND_STEP = 0.05;

/**
 * Turning round at a dead end as a real car does (docs/inkroad-build.md "Car motion rules"): a forward U on R_MIN
 * arcs where the lanes lie far enough apart or round a street's turning head, else a three-point turn at walking pace.
 * The track's heading is the body's, so its reverse leg is drawn backing up.
 */
function roundTrack(o: OutOpt, a: Track, b: Track, lane: number, head: boolean): Track {
  const p0 = a.end(), p1 = b.start();
  const { segs, three } = turnRound({ x: p0.x, y: p0.y, a: a.h1 }, { x: p1.x, y: p1.y, a: b.h0 }, head);
  const path = pathOf(segs);
  const at = { x: 0, y: 0, a: 0, dir: 1 as 1 | -1 };
  const n = Math.max(2, Math.ceil(path.len / ROUND_STEP));
  const pts = Array.from({ length: n + 1 }, (_, i) => { poseAlong(path, (path.len * i) / n, at); return { x: at.x, y: at.y }; });
  const t = new Track(`C${o.key}:${lane}`, TURN_T, pts, three ? REVERSE_PLAYED * TURN_PACE_SHARE : MANOEUVRE_PACE, { z: (u) => a.zs[a.n]! * (1 - u) + b.zs[0]! * u, step: ROUND_STEP });
  for (let i = 0; i <= t.n; i++) {
    // Point i of the resampled track lies i/n of the way along the path (its chords cut the cusps: never t.len).
    poseAlong(path, (path.len * i) / t.n, at);
    t.hs[i] = i === 0 ? at.a : t.hs[i - 1]! + angleDiff(t.hs[i - 1]!, at.a);
  }
  t.turnRound = three ? 'three' : head ? 'head' : 'u';
  // Round a head at the speed its R_MIN arcs allow: its eased turns (src/sim/turnRound.ts) let the wheels wind in time.
  if (head && !three) t.vmax = curveCap(1 / R_MIN);
  t.cusps = cuspsOf(segs, t.len / Math.max(path.len, 1e-6));
  return t;
}

/** Px along a path where its gear changes, scaled to the track's length. */
function cuspsOf(segs: readonly { readonly len: number; readonly dir: number }[], scale: number): number[] {
  const out: number[] = [];
  let at = 0;
  segs.forEach((g, k) => { at += g.len; if (k + 1 < segs.length && segs[k + 1]!.dir !== g.dir) out.push(at * scale); });
  return out;
}

/** Under walking pace, so a brisk driver (vf up to 1.08) still backs up at walking pace. */
const TURN_PACE_SHARE = 0.9;

/** Forward pace on a manoeuvre: the most a car may take a R_MIN bend at (src/sim/parkMove.ts MANOEUVRE_SPEED). */
const MANOEUVRE_PACE = Math.sqrt(A_LAT_PLAYED * R_MIN);

function connect(w: World, n: NodeRt, o: OutOpt, lane: number): Track {
  const a = o.from.lanes[lane]!, b = o.to.lanes[outLane(o, lane)]!;
  if (o.uTurn) {
    // A street's dead end is a turning head: round it forwards (src/sim/turningHead.ts).
    const t = roundTrack(o, a, b, lane, isHead(n.j, o.from.road));
    t.node = n.i; t.from = a; t.to = b; t.left = true;
    o.conn[lane] = t;
    n.turns.push(t);
    return addTrack(w, t);
  }
  const p0 = a.end(), p1 = b.start();
  // (no line: the lanes don't meet ahead of both, so an old-style curve between them)
  const pts = turnLine(a, b)?.pts ?? curve(p0, a.h1, p1, b.h0, Math.max(4, Math.ceil(dist(p0, p1) / 3)));
  const t = new Track(`C${o.key}:${lane}`, TURN_T, pts, 0, { h0: a.h1, h1: b.h0, z: (u) => a.zs[a.n]! * (1 - u) + b.zs[0]! * u, step: TURN_STEP });
  capTurn(t, o, n.j.works > 0 && !(n.kind === 'free' && Math.abs(o.turn) < SHARP));
  t.node = n.i;
  t.from = a;
  t.to = b;
  t.left = o.turn < -SIDE;
  t.free = n.kind === 'free';
  o.conn[lane] = t;
  n.turns.push(t);
  return addTrack(w, t);
}

/** Px of the wider road a driver needs per lane it must move across before a lane drop. */
const DROP_ROOM = 80;

/**
 * A lane drop (docs/inkroad-build.md "Selecting and rebuilding part of a road"): a plain join of two arms where this
 * way runs from a wider road into a narrower one, the wider long enough to move out of the lanes that end. The ending
 * lanes then lead nowhere, so drivers change lanes before the join as at a real merge taper. A wide road straight
 * from a map gate (the ministry's highway into town, where cars come on in every lane) and a short wide stub keep
 * every lane joined into the narrow road, as before.
 */
export const dropsLanes = (n: NodeRt, l: LinkRt, o: OutOpt): boolean =>
  n.kind === 'free' && !n.j.ramp && !o.uTurn && o.to.carLanes < l.carLanes && (l.fromNode.kind !== 'gate' || lineLength(l.road.line) >= LONG_GATE_ROAD)
  && lineLength(l.road.line) >= DROP_ROOM * (l.carLanes - o.to.carLanes);
/**
 * A gate's road this long is a highway into town (Saffron Bay's from the capital, 16 cells), not a stub: its lanes
 * drop before it narrows, as at any merge, and drivers come in from the gate in the lanes that go on (place.ts).
 * Shorter gate roads keep every lane joined, as on the fixed maps.
 */
export const LONG_GATE_ROAD = 12 * 40;

/** The lanes of l a turn o is made from: free nodes connect only the lanes meant for it; others all, so nobody is ever stuck. */
function lanesFor(n: NodeRt, l: LinkRt, o: OutOpt): number[] {
  return l.lanes.map((_, i) => i).filter((i) => !(n.kind === 'free' && (i < o.lo || (i > o.hi && i < l.carLanes))));
}

function connectAll(w: World, n: NodeRt): void {
  for (const l of n.ins) for (const o of l.opts) for (const i of lanesFor(n, l, o)) connect(w, n, o, i);
}

/**
 * Px each lane end must give up so every turn through its junction gets the road radius (buildWorld rebuilds the
 * lanes with them): keyed `${link id}:0` for a link's start and `${link id}:1` for its end. Rings and gates have none.
 */
export function turnTrims(w: World): Map<string, number> {
  const out = new Map<string, number>();
  const put = (key: string, px: number): void => { if (px > (out.get(key) ?? 0)) out.set(key, px); };
  for (const n of w.nodes) {
    if (n.kind === 'gate' || n.kind === 'ring') continue;
    for (const l of n.ins) {
      const opts = makeOpts(n, l);
      laneRules(l, opts, n);
      for (const o of opts) {
        if (o.uTurn) continue;
        for (const i of lanesFor(n, l, o)) {
          const line = turnLine(l.lanes[i]!, o.to.lanes[outLane(o, i)]!);
          if (!line) continue;
          put(`${l.link.id}:1`, line.trimIn);
          put(`${o.to.link.id}:0`, line.trimOut);
        }
      }
    }
  }
  return out;
}

function priorities(n: NodeRt): void {
  const rank = (l: LinkRt): number => ROADS[l.road.type].lanes;
  const ranks = n.ins.map(rank);
  const equal = ranks.every((r) => r === ranks[0]);
  for (const l of n.ins) {
    for (const o of l.opts) {
      for (const t of o.conn) {
        if (!t) continue;
        if (n.kind === 'signal') t.prio = t.left ? 0 : 1;
        else {
          t.prio = equal ? 0 : rank(l) * 2 + (t.left ? 0 : 1);
          t.oneByOne = equal;
          t.giveWay = equal || rank(l) < Math.max(...ranks);
        }
      }
    }
  }
}

type Pair = SweepPair; // turn i, turn k, end on k, end on i, wide only
const cache = new Map<string, readonly Pair[]>();
const CACHE_MAX = 600;

const sig = (t: Track): string => `${t.xs[0]!.toFixed(1)},${t.ys[0]!.toFixed(1)},${t.hs[0]!.toFixed(2)},${t.xs[t.n]!.toFixed(1)},${t.ys[t.n]!.toFixed(1)},${t.hs[t.n]!.toFixed(2)}`;

function conflicts(n: NodeRt): void {
  const key = n.turns.map(sig).join('|');
  let pairs = cache.get(key);
  if (!pairs) {
    if (cache.size > CACHE_MAX) cache.clear();
    pairs = sweepPairs(n.turns);
    cache.set(key, pairs);
  }
  for (const [i, k, endK, endI, wide] of pairs) {
    const p = n.turns[i]!, q = n.turns[k]!;
    (p.conflicts as Conflict[]).push({ other: q, end: endK, ...(wide ? { wide } : {}) });
    (q.conflicts as Conflict[]).push({ other: p, end: endI, ...(wide ? { wide } : {}) });
  }
}

/** Turns that come out in the same lane of a free node zip together. */
export function zip(turns: readonly Track[]): void {
  for (const t of turns) t.merge = turns.filter((q) => q !== t && q.to === t.to && q.from !== t.from);
}

const TURN_DELAY = { left: 1.2, right: 0.5, straight: 0.2, uTurn: 4 } as const;

/**
 * Seconds a turn costs over driving on at the roads' speed: slowing to its cap, crossing at it, pulling away again
 * (the sim's own IDM rates), so routes and estimates know a tight turn is slow.
 */
function slowdown(o: OutOpt): number {
  const t = o.conn.find((q) => q !== null);
  if (!t) return 0;
  const v = Math.min(o.from.link.freeSpeed, o.to.link.freeSpeed), vt = Math.max(1, Math.min(v, t.vmax));
  const brake = IDM.brake * CURVE_PLAN;
  return t.len / vt - t.len / v + ((v - vt) ** 2 / (2 * v)) * (1 / brake + 1 / IDM.accel);
}

export function buildNode(w: World, n: NodeRt): void {
  for (const l of n.ins) {
    l.opts = makeOpts(n, l);
    laneRules(l, l.opts, n);
    for (const o of l.opts) {
      o.delay = n.kind === 'free' && !o.uTurn ? 0 : o.uTurn ? TURN_DELAY.uTurn : o.turn < -SIDE ? TURN_DELAY.left : o.turn > SIDE ? TURN_DELAY.right : TURN_DELAY.straight;
    }
  }
  if (n.kind === 'gate') { for (const l of n.ins) l.opts = []; return; }
  if (n.kind === 'ring') { buildRing(w, n); return; }
  connectAll(w, n);
  for (const l of n.ins) for (const o of l.opts) o.delay += slowdown(o);
  if (n.kind === 'free') { zip(n.turns); return; }
  priorities(n);
  conflicts(n);
  if (n.kind === 'signal') {
    const arms = n.j.arms.map((a) => w.roadById.get(a)!);
    n.phases = phaseArms(n.j.id, arms).map((ids) => n.ins.filter((l) => ids.includes(l.road.id)));
  }
}
