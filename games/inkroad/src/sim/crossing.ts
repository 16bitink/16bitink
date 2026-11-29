/**
 * Turning across the far side of a road (into a driveway on the left, or out of one to the far lane): the driver
 * waits for a gap in the lanes running the other way, then holds them while the body is in them (the owner,
 * November 27: cars move like real cars). Pure over the Sim; the city schedules the hold.
 */
import { poseAt, type Track } from './track';
import { IDM, kindIndex } from './tune';
import type { Sim } from './sim';
import { startLinks } from './routes';
import { laneS, type LinkRt } from './world';
import { POSE } from './store';
import { pose } from './motion';
import type { Access } from './trafficTypes';
import { FIRM_BRAKE, letsOut, mayGoBefore } from './courtesy';

/**
 * Longest a waiting driver's plan looks ahead for its gap (s). Nobody is stopped for it before then: it takes a
 * natural gap, a driver who lets it out, or (impatient) one the cars coming can brake firmly for (src/sim/courtesy.ts).
 */
export const GAP_WAIT_MAX = 30;
/** Seconds between the moments a waiting driver looks again. */
const LOOK_EVERY = 0.25;
const SLOWEST = 1;
/** A driver behind a car pulling out sees it and brakes after REACT s, comfortably (px/s², the sim's planned braking). */
const REACT = 1, COMFY = 8;
/** A car `d` px short of the stretch at v px/s reaches it within `seconds`, or could not stop short of it comfortably. */
const tooClose = (d: number, v: number, seconds: number): boolean => d / Math.max(SLOWEST, v) < seconds || d < v * REACT + (v * v) / (2 * COMFY);
/** How far up the lanes behind the junction a driver looks (px, about 5 s of street traffic). */
const UPSTREAM_PX = 320;

/** The lanes at `at` whose traffic runs against `heading` (every car lane of the other direction). */
function farLanes(sim: Sim, at: Access, heading: number): { t: Track; s: number }[] {
  if ('gate' in at) return [];
  const out: { t: Track; s: number }[] = [];
  for (const { l } of startLinks(sim.world, at)) {
    const s = laneS(l, at.s);
    poseAt(l.lanes[0]!, s, POSE);
    if (Math.cos(POSE.h - heading) >= 0) continue;
    for (let k = 0; k < l.carLanes; k++) out.push({ t: l.lanes[k]!, s });
  }
  return out;
}

interface Arrival { readonly at: number; readonly gone: number; readonly q: number; readonly d: number; readonly v: number }

/** Below this speed (px/s) a car gaining speed is setting off: it clears a point far sooner than at its speed now. */
const SETTING_OFF = 10;
/** Is the car setting off (slow, and gaining speed)? */
const settingOff = (v: number, acc: number): boolean => v < SETTING_OFF && acc > 0;
/** Seconds to cover px from v px/s gaining acc px/s² (at most the IDM's own acceleration): a car setting off. */
const coverTime = (px: number, v: number, acc: number): number => {
  const a = Math.min(acc, IDM.accel);
  return (-v + Math.sqrt(v * v + 2 * a * Math.max(0, px))) / a;
};

/**
 * A car standing over the crossing point on a known hold (state 4) is past it soon after the hold ends: one with no
 * trip left (parking into its space, or a hidden stand-in) is gone then (src/sim/traffic.ts release); one pulling out
 * with an open lane ahead sets off from rest and clears it. Taken as crawling at SLOWEST instead, a van pulling out of
 * the driveway across the street looked to block the point for its body length in seconds (12 s for a 1.7 s hold).
 * One short of the point, or pulling out behind another car, keeps the old reading.
 */
function heldArrival(sim: Sim, q: number, d: number): { at: number; gone: number } | null {
  const c = sim.cars;
  if (d > c.half[q]! || c.state[q] !== 4 || !Number.isFinite(c.until[q]!)) return null;
  const hold = Math.max(0, c.until[q]! - sim.time);
  const tripLeft = c.destRoad[q]! >= 0 || c.destNode[q]! >= 0;
  if (!tripLeft) return { at: 0, gone: hold };
  return c.ahead[q]! < 0 ? { at: 0, gone: hold + coverTime(d + 2 * c.half[q]!, 0, IDM.accel) } : null;
}

/** When each car in these lanes reaches the crossing point, and when it is past it (seconds from now), who, how far, how fast. */
function arrivals(sim: Sim, lanes: readonly { t: Track; s: number }[]): Arrival[] {
  const c = sim.cars;
  const out: Arrival[] = [];
  const add = (q: number, d: number): void => {
    const v = Math.max(SLOWEST, c.v[q]!);
    const held = heldArrival(sim, q, d);
    const gone = settingOff(c.v[q]!, c.acc[q]!) ? coverTime(d + 2 * c.half[q]!, c.v[q]!, c.acc[q]!) : (d + 2 * c.half[q]!) / v;
    out.push({ at: held?.at ?? Math.max(0, (d - c.half[q]!) / v), gone: held?.gone ?? Math.max(0, gone), q, d: d - c.half[q]!, v: c.v[q]! });
  };
  for (const { t, s } of lanes) {
    for (let q = t.head; q >= 0; q = c.behind[q]!) {
      if (c.s[q]! - c.half[q]! > s + c.half[q]!) continue;
      add(q, s - c.s[q]!);
    }
    // A driver sees past the junction behind: cars on the links that lead into this lane (and may turn onto it).
    for (const o of sim.world.links[t.link]?.preds ?? []) {
      if (o.from.fromNode === o.to.node) continue;
      for (let k = 0; k < o.from.carLanes; k++) {
        const up = o.from.lanes[k]!;
        for (let q = up.head; q >= 0; q = c.behind[q]!) {
          const mine = c.opt[q];
          if (mine && mine !== o) continue;
          const d = up.len - c.s[q]! + s;
          if (d > UPSTREAM_PX) continue;
          add(q, d);
        }
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * Seconds until a driver waiting to cross the far lanes at `at` goes (0: now), at most GAP_WAIT_MAX: each car coming
 * is far enough for a `gap`-second gap, or lets it out (its one draw), or, the longer the wait, can brake firmly for it.
 * Cars are taken to keep their speed while it waits. `waiter`: the waiting car's uid (-1: nobody's draws count).
 */
export function gapAcross(sim: Sim, at: Access, heading: number, gap: number, waiter = -1): number {
  const list = arrivals(sim, farLanes(sim, at, heading));
  for (let t = 0; t < GAP_WAIT_MAX; t += LOOK_EVERY) if (list.every((a) => goesBefore(sim, a, t, gap, waiter))) return t;
  return GAP_WAIT_MAX;
}

/** At `t` s from now, may the waiting car go before this one (already past, far enough, letting it out, or able to brake firmly)? */
function goesBefore(sim: Sim, a: Arrival, t: number, gap: number, waiter: number): boolean {
  if (a.gone <= t) return true;
  const d = a.d - a.v * t;
  if (d <= 0) return false;
  const courteous = waiter >= 0 && letsOut(sim.seed, sim.courtesy, sim.cars.uid[a.q]!, waiter);
  return mayGoBefore(a.at - t >= gap, d, a.v, t, courteous);
}

/** Lane t at s for a stand-in: free, held already (a stand-in stands there), or busy (a body there, or a car that can't stop for it). */
function roomAt(sim: Sim, t: Track, s: number, h: number): 'free' | 'held' | 'busy' {
  const c = sim.cars;
  for (let q = t.head; q >= 0; q = c.behind[q]!) {
    const gap = Math.abs(c.s[q]! - s) - c.half[q]! - h;
    if (gap < 1) return c.state[q] === 4 && Math.abs(c.s[q]! - s) < 1 ? 'held' : 'busy';
    // A car coming that could not stop for it any more (at the firm braking a gap was taken for) is let through.
    if (c.s[q]! < s && gap < (c.v[q]! * c.v[q]!) / (2 * FIRM_BRAKE) + 1) return 'busy';
  }
  return 'free';
}

/**
 * Holds the far lanes at `at` for `seconds` with hidden stand-ins (as a double-parked car's). Returns how many lanes
 * are still not held (a car there, or one coming that can't stop any more): the caller tries those again shortly.
 */
export function holdAcross(sim: Sim, at: Access, heading: number, seconds: number): number {
  const c = sim.cars;
  let missed = 0;
  for (const { t, s } of farLanes(sim, at, heading)) {
    const i = c.take(kindIndex('car'));
    if (i < 0) break;
    // Physically free is enough: the drivers coming were checked for their gap, and brake for it now.
    const room = s < c.half[i]! || s > t.len - c.half[i]! ? 'held' : roomAt(sim, t, s, c.half[i]!);
    if (room !== 'free') { c.drop(i); if (room === 'busy') missed++; continue; }
    c.state[i] = 4;
    c.until[i] = sim.time + seconds;
    c.born[i] = sim.time;
    c.insert(i, t, s);
    c.link[i] = t.link;
    pose(sim, i);
  }
  return missed;
}

export type { LinkRt };

/**
 * A car about to pull into its own lanes at `at` (heading `heading`): are they clear of every body from `back` px
 * behind the point to `ahead` px past it, with no car arriving there within `seconds` (the time its move holds them)?
 */
export function laneClear(sim: Sim, at: Access, heading: number, back: number, ahead: number, seconds: number, waiter = -1, waited = 0): boolean {
  if ('gate' in at) return true;
  const c = sim.cars;
  // Too close, unless that driver lets it out or (after a wait) can brake firmly for it (src/sim/courtesy.ts).
  const blocks = (q: number, d: number): boolean => tooClose(d, c.v[q]!, seconds) && !mayGoBefore(false, d, c.v[q]!, waited, waiter >= 0 && letsOut(sim.seed, sim.courtesy, c.uid[q]!, waiter));
  for (const { l } of startLinks(sim.world, at)) {
    const s = laneS(l, at.s);
    poseAt(l.lanes[0]!, s, POSE);
    if (Math.cos(POSE.h - heading) < 0) continue;
    for (let k = 0; k < l.carLanes; k++) {
      const t = l.lanes[k]!;
      for (let q = t.head; q >= 0; q = c.behind[q]!) {
        // A car standing (its own stand-in, a double-parked or broken-down car, a stander) is no traffic coming: the
        // way out is planned clear of its body (src/city/movePlan.ts), so a row of standers never locks each other in.
        if (c.state[q]! >= 2) continue;
        const front = c.s[q]! + c.half[q]!, rear = c.s[q]! - c.half[q]!;
        if (front > s - back && rear < s + ahead) return false;
        if (front <= s - back && blocks(q, s - back - front)) return false;
      }
      // And the cars coming up to it round the junction behind.
      for (const o of sim.world.links[t.link]?.preds ?? []) {
        if (o.from.fromNode === o.to.node) continue;
        for (let m = 0; m < o.from.carLanes; m++) {
          const up = o.from.lanes[m]!;
          for (let q = up.head; q >= 0; q = c.behind[q]!) if (blocks(q, up.len - c.s[q]! - c.half[q]! + s - back)) return false;
        }
      }
    }
  }
  return true;
}

/**
 * Someone is turning round at the dead end the lanes at `at` start from (on the turn, or let onto it), or is let into
 * those lanes from it: a vehicle joining the street's end waits, as a driver at a cul-de-sac's gate waits for one going round.
 */
export function turningAt(sim: Sim, at: Access): boolean {
  if ('gate' in at) return false;
  for (const { l } of startLinks(sim.world, at)) {
    if (l.lanes.some((t) => t.incoming > 0)) return true;
    for (const o of l.preds) if (o.uTurn && o.conn.some((k) => !!k && k.occ.length > 0)) return true;
  }
  return false;
}

/** Nobody new is let onto the turn round at the dead end the lanes at `at` start from, for `seconds` (a lorry joins there). */
export function shutTurn(sim: Sim, at: Access, seconds: number): void {
  if ('gate' in at) return;
  for (const { l } of startLinks(sim.world, at)) for (const o of l.preds) {
    if (o.uTurn) for (const k of o.conn) if (k) k.shutUntil = Math.max(k.shutUntil, sim.time + seconds);
  }
}
