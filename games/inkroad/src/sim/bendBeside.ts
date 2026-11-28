/**
 * Side by side on a bend (round 8): on a curve a long body's middle bulges in and its ends swing out (its sagitta,
 * L²/8R), so a bus or lorry and the car in the next lane touch where on the straight they pass with room. A driver
 * behind (or level) on a bend like that drops back behind the one ahead in the next lane, as real drivers do.
 */
import { VEHICLES, LANE } from './constants';
import { poseAt, LANE_T, type Track } from './track';
import { sizeOf } from './vehicleSize';
import type { VehicleKind } from './types';
import type { Sim } from './sim';

const WID: Float32Array = Float32Array.from(VEHICLES.map((k) => sizeOf(k as VehicleKind).wid));
/** Px either side of the car over which its lane's bend is measured. */
const SPAN = 12;
/** Px the two bodies keep apart sideways. */
const SIDE_CLEAR = 0.4;
const A = { x: 0, y: 0, h: 0, z: 0 }, B = { x: 0, y: 0, h: 0, z: 0 };
/** The nearest such car's speed (set by besideGap). */
export const BESIDE = { v: 0 };

/** The lane's radius at s (px; Infinity on a straight). */
function radiusAt(t: Track, s: number): number {
  poseAt(t, Math.max(0, s - SPAN), A);
  poseAt(t, Math.min(t.len, s + SPAN), B);
  const dh = Math.abs(Math.atan2(Math.sin(B.h - A.h), Math.cos(B.h - A.h)));
  return dh < 1e-3 ? Infinity : (2 * SPAN) / dh;
}

/** Gap (px) to a car ahead in the next lane whose body would touch i's on this bend; Infinity when none would. */
export function besideGap(sim: Sim, i: number, t: Track): number {
  const c = sim.cars;
  if (t.kind !== LANE_T) return Infinity;
  const lanes = sim.world.links[t.link]?.lanes;
  if (!lanes || lanes.length < 2) return Infinity;
  const ri = radiusAt(t, c.s[i]!);
  const hx = Math.cos(c.heading[i]!), hy = Math.sin(c.heading[i]!);
  let best = Infinity;
  for (const k of [t.lane - 1, t.lane + 1]) {
    const o = lanes[k];
    if (!o) continue;
    for (let q = o.head; q >= 0; q = c.behind[q]!) {
      const d = (c.x[q]! - c.x[i]!) * hx + (c.y[q]! - c.y[i]!) * hy;
      if (d > c.body[i]! + c.body[q]! + 2) continue;
      if (d <= 0) break;
      // Both bodies' sagittas against the room the lanes leave between them (the bend where either of them is).
      const r = Math.min(ri, radiusAt(o, c.s[q]!));
      if (r === Infinity) continue;
      const sag = ((2 * c.body[i]!) ** 2 + (2 * c.body[q]!) ** 2) / (8 * r);
      const room = LANE - (WID[c.kind[i]!]! + WID[c.kind[q]!]!) / 2 - SIDE_CLEAR;
      if (sag > room && d - c.body[i]! - c.body[q]! < best) { best = d - c.body[i]! - c.body[q]!; BESIDE.v = c.v[q]!; }
    }
  }
  return best;
}
