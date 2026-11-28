/**
 * Slots on turn paths (round 8): a parked car standing where a bus or lorry turning at a junction sweeps is hit by
 * it, so such a slot is never offered. Checked once per place and network (src/sim/turnSweeps.ts wide sweeps).
 */
import { bodyAt } from '../sim/vehicleSize';
import type { Spot } from './day';
import { slotBodyPose } from './movePlan';
import type { City } from './state';

const CACHE = new WeakMap<Spot, { readonly net: unknown; readonly n: number; readonly blocked: ReadonlySet<number> }>();

/** Slots of this place a turning bus or lorry would hit. */
export function blockedSlots(c: City, spot: Spot, count: number): ReadonlySet<number> {
  const have = CACHE.get(spot);
  if (have && have.net === c.net && have.n === count) return have.blocked;
  const blocked = new Set<number>();
  for (let k = 0; k < count; k++) {
    const p = slotBodyPose(c, spot, k);
    if (p && c.traffic.onTurnPath?.(bodyAt('car', p.x, p.y, p.a))) blocked.add(k);
  }
  CACHE.set(spot, { net: c.net, n: count, blocked });
  return blocked;
}
