import { GAME_PACE, PX_PER_M } from '../../sim/kinematics';
import type { SandCarView } from '../../sim/types';
import { sizeOf } from '../../sim/vehicleSize';
import type { VehiclePart } from './vehicleKit';

/**
 * A works bus's crew on foot (docs/inkroad-build.md "Construction (part B): motions and drawn deliveries"): they step
 * off at its door one after another, walk over the sand to the gate at a walker's pace and go in there; before it
 * leaves they come back out of the gate and board. One figure for five real workers. A figure appears only at the bus's
 * door and goes only through the door or the gate, never in the open.
 */
export interface Walker { readonly id: string; readonly x: number; readonly y: number; readonly part: VehiclePart; readonly flip: boolean }

/** Plan px a walker makes per second of the clock: 1.3 m/s, played at the cars' pace. */
export const WALK_PX_S = 1.3 * PX_PER_M * GAME_PACE;
/** Real workers one figure stands for. */
export const PER_FIGURE = 5;
/** Clock seconds between two figures stepping off (or boarding). */
const STAGGER = 0.35;
/** Plan px of one walk frame (a step). */
const STRIDE = 1.6;

/** Share of a bus's stand the walk in (and the walk back) may take at most. */
const WALK_SHARE = 0.45;

/** A brisk walk: the quickest a crew is drawn walking (twice a walker's pace). */
const BRISK = 2;

/**
 * Px/s the crew walks: a walker's pace, briskly when the day's compressed clock gives the bus a short stand; 0 when even
 * that would leave someone out on the sand as it leaves (that crew stays aboard: nobody vanishes in the open).
 */
export function paceFor(len: number, stay: number, n: number): number {
  const need = len / Math.max(1e-6, stay * WALK_SHARE - n * STAGGER);
  if (stay * WALK_SHARE <= n * STAGGER || need > WALK_PX_S * BRISK) return 0;
  return Math.max(WALK_PX_S, need);
}

/** The bus's door: its kerb side (the right), at its middle, a step out. */
export function doorOf(v: SandCarView): { x: number; y: number } {
  const out = sizeOf('bus').wid / 2 + 1.5;
  return { x: v.x - Math.sin(v.a) * out, y: v.y + Math.cos(v.a) * out };
}

/** Every figure of a bus's crew walking now (none while it drives or when it brought no crew). */
export function crewWalkers(v: SandCarView): Walker[] {
  if (v.kind !== 'bus' || !v.gate || !v.crew || v.stoodS === undefined || v.leavesS === undefined) return [];
  const door = doorOf(v);
  const len = Math.hypot(v.gate.x - door.x, v.gate.y - door.y);
  if (len < 1) return [];
  const n = Math.ceil(v.crew / PER_FIGURE);
  const pace = paceFor(len, v.stoodS + v.leavesS, n);
  if (pace === 0) return [];
  const out: Walker[] = [];
  for (let k = 0; k < n; k++) {
    const inDone = (v.stoodS - k * STAGGER) * pace;
    if (inDone > 0 && inDone < len) out.push(walker(`${v.uid}:i${k}`, door, v.gate, inDone / len, inDone));
    const backLeft = (v.leavesS - k * STAGGER) * pace;
    if (backLeft > 0 && backLeft < len) out.push(walker(`${v.uid}:o${k}`, door, v.gate, backLeft / len, backLeft, true));
  }
  return out;
}

/** A figure `f` of the way from the door to the gate, its walk frame by the distance walked, facing the way it goes. */
function walker(id: string, door: { x: number; y: number }, gate: { x: number; y: number }, f: number, walked: number, back = false): Walker {
  const part = `worker-walk-${Math.floor(walked / STRIDE) % 4}` as VehiclePart;
  const right = gate.x >= door.x;
  return { id, x: door.x + (gate.x - door.x) * f, y: door.y + (gate.y - door.y) * f, part, flip: back ? right : !right };
}
