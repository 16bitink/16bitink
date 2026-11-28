/**
 * Junction conflicts by geometry (round 8): two turns conflict where the bodies driven along them would ever touch,
 * body box against body box over the actual clothoid turns, not where their centre lines come within a fixed distance.
 * Two tables: a car's body, and the widest body (buses, lorries) for pairs only a wide vehicle makes touch, so two
 * parallel turns are granted together to cars but never to a bus beside anything.
 */
import { bodiesOverlap, sizeOf, type Body } from './vehicleSize';
import { paramsOf } from './vehicle/params';
import { VEHICLES } from './constants';
import type { Track } from './track';
import type { VehicleKind } from './types';

/** A design body: its size and how far its middle sits ahead of the rear axle the track is drawn for. */
interface Design { readonly len: number; readonly wid: number; readonly toMiddle: number; readonly half: number }

const designOf = (kind: VehicleKind): Design => {
  const s = sizeOf(kind);
  return { len: s.len, wid: s.wid, toMiddle: paramsOf(kind).toMiddle, half: s.len / 2 };
};
/** The car table's body, and the wide table's (the longest and widest of the big vehicles that drive junctions). */
const CAR = designOf('car');
const WIDE_KINDS: readonly VehicleKind[] = ['bus', 'truck', 'school'];
const WIDE: Design = WIDE_KINDS.map(designOf).reduce((m, d) => (d.len * d.wid > m.len * m.wid ? d : m));

/** Clearance (px) two bodies keep in the box. */
const CLEAR = 0.6;
/** Px between body samples along a turn. */
const STEP = 2;

/** Is this vehicle kind wider than a car (it uses the wide table)? */
export const WIDE_KIND: Uint8Array = Uint8Array.from(VEHICLES.map((k) => (sizeOf(k as VehicleKind).wid > CAR.wid + 0.01 ? 1 : 0)));

interface Swept { readonly bodies: readonly Body[]; readonly s: readonly number[] }

/** The body along a turn, rear axle on its line, from its rear axle still on the lane before to its end. */
function sweep(t: Track, d: Design): Swept {
  const bodies: Body[] = [], s: number[] = [];
  const h0 = t.hs[0]!;
  for (let u = -d.toMiddle; u <= t.len - d.toMiddle + 1e-6; u += STEP) {
    let x: number, y: number, h: number;
    if (u < 0) { h = h0; x = t.xs[0]! + Math.cos(h0) * u; y = t.ys[0]! + Math.sin(h0) * u; }
    else { const k = Math.min(t.n, Math.round(u * t.inv)); x = t.xs[k]!; y = t.ys[k]!; h = t.hs[k]!; }
    bodies.push({ x: x + Math.cos(h) * d.toMiddle, y: y + Math.sin(h) * d.toMiddle, a: h, len: d.len, wid: d.wid });
    s.push(u + d.toMiddle);
  }
  return { bodies, s };
}

/** Last s on each turn (its middle) at which its body touches the other's sweep, or null when they never touch. */
function touch(p: Swept, q: Swept): readonly [number, number] | null {
  let endP = -1, endQ = -1;
  for (let i = 0; i < p.bodies.length; i++) {
    for (let k = 0; k < q.bodies.length; k++) {
      if (!bodiesOverlap(p.bodies[i]!, q.bodies[k]!, -CLEAR)) continue;
      if (p.s[i]! > endP) endP = p.s[i]!;
      if (q.s[k]! > endQ) endQ = q.s[k]!;
    }
  }
  return endP < 0 ? null : [endP, endQ];
}

const STARTS = new WeakMap<Track, Map<Track, number>>();
/**
 * First s on turn p (its middle) at which the widest body driven along it touches the widest body along q (cached):
 * where a car turning on p first gets in q's way (round 10: a waiting driver goes when the car on q is past by then).
 */
export function touchStart(p: Track, q: Track): number {
  const byQ = STARTS.get(p) ?? STARTS.set(p, new Map()).get(p)!;
  let s = byQ.get(q);
  if (s === undefined) {
    const a = sweep(p, WIDE), b = sweep(q, WIDE);
    const k = a.bodies.findIndex((x) => b.bodies.some((y) => bodiesOverlap(x, y, -CLEAR)));
    s = k < 0 ? Infinity : a.s[k]!;
    byQ.set(q, s);
  }
  return s;
}

const WIDE_SWEEPS = new WeakMap<Track, readonly Body[]>();
/** The widest body driven along a turn (cached per track). */
export function wideSweep(t: Track): readonly Body[] {
  let b = WIDE_SWEEPS.get(t);
  if (!b) { b = sweep(t, WIDE).bodies; WIDE_SWEEPS.set(t, b); }
  return b;
}

/** Does this standing body stand on any of these turns' paths (a bus or lorry turning there would hit it)? */
export function onTurnPaths(turns: Iterable<Track>, b: Body): boolean {
  for (const t of turns) {
    if (Math.hypot(t.xs[0]! - b.x, t.ys[0]! - b.y) > t.len + 40) continue;
    if (wideSweep(t).some((o) => bodiesOverlap(o, b, -CLEAR))) return true;
  }
  return false;
}

/** A conflicting pair of turns: indexes, where each is out of the way (its tail past it), and whether only a wide body makes them touch. */
export type SweepPair = readonly [number, number, number, number, boolean];

/** Every pair of turns from different lanes whose bodies would touch: by the car table, else by the wide one. */
export function sweepPairs(turns: readonly Track[]): SweepPair[] {
  const cars = turns.map((t) => sweep(t, CAR)), wides = turns.map((t) => sweep(t, WIDE));
  const out: SweepPair[] = [];
  for (let i = 0; i < turns.length; i++) {
    for (let k = i + 1; k < turns.length; k++) {
      if (turns[i]!.from === turns[k]!.from) continue;
      const car = touch(cars[i]!, cars[k]!);
      // `end` is compared with the tail (s - half): out of the way once its middle is past the last touch.
      if (car) { out.push([i, k, car[1] - CAR.half, car[0] - CAR.half, false]); continue; }
      const wide = touch(wides[i]!, wides[k]!);
      if (wide) out.push([i, k, wide[1] - CAR.half, wide[0] - CAR.half, true]);
    }
  }
  return out;
}
