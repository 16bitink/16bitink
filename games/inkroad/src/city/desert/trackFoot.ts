import { CELL } from '../../sim/constants';
import { halfWidth, sidewalkWidth } from '../../sim/roadGeom';
import type { Network } from '../../sim/trafficTypes';
import { headDiscs } from '../../sim/turningHead';
import type { Pt } from '../../sim/types';
import { distToLine } from '../geometry';

/**
 * A road's footprint on the sand (its paving, kerbs and sidewalks, a street's turning head included) against the tyre
 * ruts drawn there: no rut shows on or under it (round 2 of the port street: the track a street replaced still showed
 * over its head's kerb). Pure.
 */

/** Px a track stamp's ruts run either side of its middle along its heading (the stamp is 1.75 cells long, its ends fade). */
export const MARK_HALF = CELL * 0.75;
/** Px of the ruts' own half width across the stamp. */
export const RUT_HALF = 6;
/** Points sampled along a stamp, as shares of MARK_HALF. */
const ALONG = [-1, -0.5, 0, 0.5, 1] as const;

export interface Footprint {
  readonly roads: readonly { readonly line: readonly Pt[]; readonly reach: number }[];
  readonly heads: readonly { readonly x: number; readonly y: number; readonly r: number }[];
}

const cache = new WeakMap<object, Footprint>();
/** Every ground road's footprint on a network, once per network: its line and reach, each turning head's circle. */
export function footprintOf(net: Network): Footprint {
  const have = cache.get(net);
  if (have) return have;
  const kerb = sidewalkWidth({ type: 'street' });
  const made: Footprint = {
    roads: net.roads.filter((r) => !r.flyover).map((r) => ({ line: r.line, reach: halfWidth(r) + sidewalkWidth(r) })),
    heads: headDiscs(net).map((d) => ({ x: d.x, y: d.y, r: d.r + kerb })),
  };
  cache.set(net, made);
  return made;
}

/** Is a point within `pad` px of the footprint? */
const nearFoot = (f: Footprint, p: Pt, pad: number): boolean =>
  f.roads.some((r) => distToLine(r.line, p) <= r.reach + pad) || f.heads.some((d) => Math.hypot(p.x - d.x, p.y - d.y) <= d.r + pad);

/** Would a rut stamp drawn at (x, y) along heading `a` lie on or under a road's footprint? */
export function markOnRoad(f: Footprint, x: number, y: number, a: number): boolean {
  const c = Math.cos(a), s = Math.sin(a);
  return ALONG.some((k) => nearFoot(f, { x: x + c * k * MARK_HALF, y: y + s * k * MARK_HALF }, RUT_HALF));
}
