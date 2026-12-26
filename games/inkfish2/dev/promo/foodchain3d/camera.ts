/** Where the camera is, and how bright the sea is, at every moment. */
import type { Shot } from '../sea3d';
import { ramp, track } from '../timing';
import { BEAT, LOOP_S } from './beats';
import { lightOf } from './sea';
import { LENS } from './story';

/** Where the throat ends, on the way to the camera's first place. */
export const THROAT = { x: 2, y: 3, from: 80, to: 14 } as const;

const FIRST = { x: 0.36, y: 0.52, d: 8.2 } as const;
const L = LOOP_S;
interface View { readonly x: number; readonly y: number; readonly d: number; readonly fov: number }

const before = (t: number): View => ({
  x: track([[0, FIRST.x], [BEAT.snap1, 0.55], [0.9, 1.1], [1.7, 6], [2.4, 13.4], [3, 16.2], [3.7, 17.2], [4.4, 17], [5, 24], [5.7, 40], [6.2, LENS.x]], t),
  y: track([[0, FIRST.y], [0.9, 1.3], [2.4, 1.7], [4.4, 1.5], [5, -3], [5.7, -9], [6.7, LENS.y]], t),
  d: track([[0, FIRST.d], [BEAT.snap1, 8], [1.1, 13], [1.9, 18], [3, 19.5], [4.3, 18.6], [5, 30], [5.8, 44], [6.7, LENS.z]], t),
  fov: 30,
});
const after = (t: number): View => ({
  x: track([[BEAT.engulf, THROAT.x], [BEAT.out, THROAT.x], [9.9, 3.3], [L - 1, 0.75], [L, FIRST.x]], t),
  y: track([[BEAT.engulf, THROAT.y], [BEAT.out, THROAT.y], [10, 1.1], [L - 1, 0.75], [L, FIRST.y]], t),
  d: track([[BEAT.engulf, 76], [BEAT.out, 14.6], [10, 12.4], [L - 0.9, 10.6], [L, FIRST.d]], t),
  fov: track([[9, 66], [9.95, 30]], t),
});

const SNAPS = [[BEAT.snap1, 0.05], [BEAT.grip2, 0.06], [BEAT.snap2, 0.16], [BEAT.grip3, 0.2], [BEAT.snap3, 0.6]] as const;
/** A jolt with every bite, in units, that dies away in a third of a second. */
export const joltAt = (t: number): number => SNAPS.reduce((sum, [at, size]) => sum + (t < at ? 0 : size * Math.exp(-(t - at) * 9)), 0);

export function shotAt(t: number): Shot {
  const inside = t >= BEAT.engulf;
  const { x, y, d, fov } = inside ? after(t) : before(t);
  const jolt = joltAt(t);
  const [jx, jy] = [Math.sin(t * 91) * jolt, Math.cos(t * 77) * jolt];
  const day = inside ? track([[8.7, 0.1], [9.7, 1]], t) : track([[BEAT.dark, 1], [5.35, 0.2], [6.3, 0.2], [6.8, 0.42], [7.6, 0.36]], t);
  return {
    eye: [x + jx * 0.5, y + jy * 0.5, d],
    target: [x + jx, y + jy, 0],
    fov,
    tilt: 0.05 * Math.sin((2 * Math.PI * t) / L) * (inside ? 1 : 1 - ramp(t, 5, 6)),
    day,
    // The sea's own clock jumps back one loop in the dark of the throat, where nobody can see it, so it is right again at frame 1.
    clock: 100 + (inside ? t - L : t),
    light: lightOf(inside ? 0 : ramp(t, 1.2, 2.6) * (1 - ramp(t, BEAT.dark, 5.5)), inside ? 0 : ramp(t, 5.2, 6.2)),
    exposure: inside ? 1.12 : 1.12 + 0.5 * ramp(t, BEAT.dark, 5.6),
  };
}
