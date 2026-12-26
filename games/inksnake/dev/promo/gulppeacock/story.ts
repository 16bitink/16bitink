import { curveAt, type Key, lerp, ramp, window01 } from '../short';
import type { Pt } from '../sprites';

/**
 * "How did that fit a whole peacock": side on, one place, no crawl. The meal
 * answers back, and the loop closes on a sneeze:
 *
 *   0     frame 1: the python's jaws hold a peacock by the breast, the train sweeping left, "fits or not?"
 *   1.15  FWOOMP: the fan snaps open, bigger than the snake; "he votes NOT"
 *   2.3   the snake looks up at it, thinks, blinks
 *   3.6   the fan folds, slowly
 *   4.65  gulp, 5.4 gulp, 6.1 gulp: breast, shoulders, the head last of the body
 *   6.75  the train slides in like a long scarf; 7.5 snap: one eye-feather left out
 *   8.0   "it kept a souvenir"; the lump travels down; the fact line
 *   11.9  the feather curls up and tickles the nose; 12.8 the sneeze: out he comes, upright, into frame 1.
 *
 * World units are screen px on frame 1. `a` runs along the bird from its
 * breast (0) through the rump (RUMP) to the train's end; `d` runs back along
 * the snake from its snout. `rim` is the `a` the closed lips would be at.
 */
export const LOOP_S = 13.5;
export const FAN_AT = 1.15;
export const GULPS = [4.65, 5.4, 6.1] as const;
export const SLURP_AT = 6.75;
export const SNAP_AT = 7.5;
export const TICKLE_AT = 11.7;
export const SNEEZE_AT = 12.8;

/** Px per art unit of the python's head and body (its body is 24 units wide). */
export const U = 7.4;
export const NECK_W = 24 * U;
export const BODY_LEN = 3420;
/** How far behind the snout the jaws hinge. */
export const HINGE = 46 * U;
export const RIM_0 = 128;
/** Where the bird's breast is while he stands, world x. */
const BREAST_X = 822;
export const RUMP = 300;
export const RIM_FULL = 880;
/** How far the souvenir sticks out of the shut mouth. */
export const SOUVENIR = 190;

export const wrap = (s: number): number => ((s % LOOP_S) + LOOP_S) % LOOP_S;
/** Time measured from the loop point: negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

const RIM: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 0 }, { t: 4.55, at: RIM_0, rate: 0 }, { t: 4.68, at: 118, rate: 0 },
  { t: 4.98, at: 180, rate: 0 }, { t: 5.36, at: 170, rate: 0 }, { t: 5.72, at: 235, rate: 0 },
  { t: 6.08, at: 225, rate: 0 }, { t: 6.52, at: 335, rate: 0 }, { t: SLURP_AT, at: 340, rate: 60 },
  { t: SNAP_AT, at: RIM_FULL, rate: 0 }, { t: SNEEZE_AT, at: RIM_FULL, rate: 0 }, { t: 13.02, at: 330, rate: -1500 }, { t: 13.24, at: RIM_0, rate: 0 }, { t: LOOP_S, at: RIM_0, rate: 0 },
];
export const rimAt = (t: number): number => curveAt(RIM, t).at;

const SNOUT_X: readonly Key[] = [
  { t: SNEEZE_AT - 0.75, at: 492, rate: 0 }, { t: SNEEZE_AT - 0.05, at: 555, rate: 0 }, { t: SNEEZE_AT + 0.1, at: 500, rate: 0 }, { t: 13.2, at: 710, rate: 0 }, { t: LOOP_S, at: 694, rate: 0 },
];
const SNOUT_Y: readonly Key[] = [
  { t: 0, at: 880, rate: 0 }, { t: 4.6, at: 880, rate: 0 }, { t: 6.6, at: 925, rate: 0 }, { t: 7.6, at: 925, rate: 0 }, { t: 8.6, at: 940, rate: 0 }, { t: SNEEZE_AT - 0.75, at: 940, rate: 0 },
  { t: SNEEZE_AT - 0.05, at: 850, rate: 0 }, { t: SNEEZE_AT + 0.12, at: 930, rate: 0 }, { t: 13.25, at: 880, rate: 0 }, { t: LOOP_S, at: 880, rate: 0 },
];
/** The snout in the world: it walks up the planted bird, then stands still while the train slides in. */
export function snoutAt(t: number): Pt {
  const x = t < SNEEZE_AT - 0.75 ? BREAST_X - Math.min(rimAt(t), 330) : curveAt(SNOUT_X, t).at;
  const tug = 5 * Math.sin(2 * Math.PI * 2 * t) * Math.max(1 - ramp(t, 0.2, 0.9), ramp(t, 13.2, LOOP_S));
  const breath = 4 * Math.sin((2 * Math.PI * t) / 1.5) * window01(t, 8, 12, 0.5);
  return { x: x + tug, y: curveAt(SNOUT_Y, t).at + breath };
}

/** The head's tilt, radians: snout up while it breathes in, down as it sneezes. */
export const tiltAt = (t: number): number =>
  0.3 * window01(t, SNEEZE_AT - 0.75, SNEEZE_AT + 0.02, 0.35) - 0.1 * window01(t, SNEEZE_AT, SNEEZE_AT + 0.35, 0.1);

const OPEN: readonly Key[] = [
  { t: 0, at: 0.36, rate: -0.35 }, { t: 0.4, at: 0.3, rate: 0 }, { t: 0.95, at: 0.3, rate: 0 }, { t: FAN_AT, at: 0.17, rate: 0 }, { t: FAN_AT + 0.17, at: 1.05, rate: 0 }, { t: FAN_AT + 0.3, at: 0.97, rate: 0 },
  { t: FAN_AT + 0.42, at: 1, rate: 0 }, { t: 3.55, at: 1, rate: 0 }, { t: 4.45, at: 0.1, rate: 0 }, { t: 5, at: 0, rate: 0 }, { t: 13.05, at: 0, rate: 0 }, { t: 13.3, at: 0.56, rate: 0 }, { t: LOOP_S, at: 0.36, rate: -0.35 },
];
/** The train: 0 folded, 0.3 frame 1's half-raised sweep, 1 the whole fan. */
export const fanOpen = (t: number): number => curveAt(OPEN, t).at;
/** The display shiver of an open fan. */
export const shiver = (t: number): number => window01(t, FAN_AT + 0.3, 3.5, 0.25);

/** 1 once the lips have shut on the souvenir. */
export const shutAt = (t: number): number => ramp(t, SNAP_AT - 0.1, SNAP_AT + 0.08) * (1 - ramp(t, SNEEZE_AT - 0.06, SNEEZE_AT + 0.05));
/** The lump's journey further down the snake, px, and back up for the sneeze. */
export const slideAt = (t: number): number => (240 * ramp(t, 6.3, 6.85) + 110 * ramp(t, SNAP_AT, 8.7)) * (1 - ramp(t, 12.15, SNEEZE_AT - 0.02));
/** How curled the souvenir is: 0 trailing, 1 its eye on the snake's nose. */
export const tickleAt = (t: number): number => ramp(t, TICKLE_AT, 12.2);

const profile = (keys: readonly (readonly [number, number])[]) => {
  const ks: readonly Key[] = keys.map(([t, at]) => ({ t, at }));
  const [first, last] = [ks[0]!.t, ks[ks.length - 1]!.t];
  const table = Array.from({ length: Math.ceil(last - first) + 2 }, (_, i) => (i === 0 || first + i >= last ? 0 : Math.max(0, curveAt(ks, first + i).at)));
  return (a: number): number => {
    if (a <= first || a >= last) return 0;
    const i = Math.floor(a - first);
    return lerp(table[i]!, table[i + 1]!, a - first - i);
  };
};
/** The bird's own body off its axis: its back and its belly. */
export const bodyTop = profile([[0, 0], [14, 42], [50, 76], [100, 98], [180, 106], [250, 94], [300, 72], [330, 40], [345, 0]]);
export const bodyBottom = profile([[0, 0], [14, 46], [60, 92], [130, 118], [200, 108], [260, 72], [310, 34], [345, 0]]);
/** What the jaws and the skin go round: the neck and head laid on the back, then the bundled train. */
export const mealTop = profile([[0, 0], [14, 44], [50, 80], [100, 112], [170, 142], [240, 150], [300, 112], [360, 64], [480, 56], [700, 74], [830, 80], [900, 40], [960, 0]]);
export const mealBottom = profile([[0, 0], [14, 46], [60, 92], [130, 118], [200, 110], [270, 80], [340, 56], [480, 52], [700, 68], [830, 74], [900, 36], [960, 0]]);

/** How far behind the snout his rump has got to, px (0 until it's past the lips). */
const frontAt = (t: number): number => (rimAt(t) <= RUMP ? 0 : (rimAt(t) - RUMP) * 0.45 + slideAt(t) * Math.min(1, (rimAt(t) - RUMP) / 40));

/** Which part of the bird lies `d` behind the snout: the train bunches up behind the lips as it's slurped. */
export function placeAt(t: number, d: number): number {
  const rim = rimAt(t);
  const front = frontAt(t);
  if (front <= 0) return rim - d;
  return d > front ? RUMP + front - d : rim - d * ((rim - RUMP) / front);
}

/** The half depth of the meal `d` behind the snout. The shut lips lie flat; swallowed whole, the lump swells a little. */
export function mealAt(t: number, d: number, side: 'top' | 'bottom'): number {
  const a = placeAt(t, d);
  const own = side === 'top' ? mealTop(a) : mealBottom(a);
  const flat = shutAt(t) * (1 - ramp(d, HINGE * 0.7, HINGE * 1.6));
  const bounce = 1 + 0.12 * Math.exp(-3 * Math.max(0, t - SNAP_AT)) * Math.cos(16 * (t - SNAP_AT)) * (t > SNAP_AT && t < 11 ? 1 : 0);
  return own * (1 - flat) * (1 + 0.14 * shutAt(t)) * bounce;
}

/** The gape with nothing in it: chews after the snap, "ah… ah…" before the sneeze, wide open through it. */
export function freeGape(t: number): number {
  const chew = [7.95, 8.3].reduce((m, c) => Math.max(m, 20 * window01(t, c, c + 0.24, 0.12)), 0);
  const ah = Math.max(38 * window01(t, 12.2, 12.5, 0.12), 60 * window01(t, 12.5, 12.8, 0.14));
  return Math.max(chew, ah, 150 * window01(t, SNEEZE_AT - 0.04, 13.3, 0.1));
}

export type SnakeEye = 'look' | 'up' | 'half' | 'squeeze' | 'happy';
export function snakeEye(t: number): SnakeEye {
  if (t < FAN_AT + 0.15) return 'look';
  if (t < 4.6) return (t > 2.55 && t < 2.67) || (t > 2.8 && t < 2.92) || (t > 3.45 && t < 3.55) ? 'half' : 'up';
  if (GULPS.some((g) => t > g && t < g + 0.4) || (t > SNAP_AT - 0.12 && t < SNAP_AT + 0.2)) return 'squeeze';
  if (t > 8 && t < 9.6) return 'happy';
  if (t > TICKLE_AT + 0.35 && t < 12.45) return 'up';
  if (t >= 12.45 && t < 13.2) return 'squeeze';
  return (t > 10.6 && t < 10.72) ? 'half' : 'look';
}

export interface HeadPose {
  readonly a: number;
  readonly h: number;
  /** Crest laid back, 0 up .. 1 flat; the head's own turn, radians. */
  readonly crest: number;
  readonly turn: number;
  readonly face: 'calm' | 'call' | 'smug';
}
const HEAD_A: readonly Key[] = [
  { t: 0, at: 264, rate: 0 }, { t: 0.9, at: 258, rate: 0 }, { t: FAN_AT + 0.2, at: 244, rate: 0 }, { t: 3.6, at: 250, rate: 0 }, { t: 4.7, at: 280, rate: 0 }, { t: 5.7, at: 316, rate: 0 }, { t: 6.4, at: 286, rate: 0 }, { t: 13.15, at: 276, rate: 0 }, { t: 13.36, at: 258, rate: 0 }, { t: LOOP_S, at: 264, rate: 0 },
];
const HEAD_H: readonly Key[] = [
  { t: 0, at: 330, rate: 0 }, { t: 0.5, at: 322, rate: 0 }, { t: 0.95, at: 300, rate: 0 }, { t: FAN_AT + 0.2, at: 348, rate: 0 }, { t: 3.6, at: 344, rate: 0 }, { t: 4.7, at: 250, rate: 0 }, { t: 5.3, at: 228, rate: 0 }, { t: 5.75, at: 178, rate: 0 }, { t: 6.25, at: 74, rate: 0 }, { t: 6.5, at: 30, rate: 0 }, { t: 13.03, at: 30, rate: 0 }, { t: 13.32, at: 348, rate: 0 }, { t: LOOP_S, at: 330, rate: 0 },
];
export function headPose(t: number): HeadPose {
  const face = (t > FAN_AT + 0.05 && t < 1.95) || t > 13.05 || t < 0.35 ? 'call' : (t > 2.2 && t < 3.3) || (t > 5.72) ? 'smug' : 'calm';
  const crest = Math.max(ramp(t, 4.6, 5.8) * (1 - ramp(t, 13.05, 13.3)), 0);
  const nod = 0.06 * Math.sin(2 * Math.PI * (4 / 3) * t);
  return { a: curveAt(HEAD_A, t).at, h: curveAt(HEAD_H, t).at, crest, turn: nod + 0.16 * window01(t, FAN_AT + 0.1, 3.5, 0.3) - 0.25 * crest, face };
}

/** The legs, from standing (0) to trailing straight out behind (1). */
export const legTuck = (t: number): number => ramp(t, 5.4, 6.05) * (1 - ramp(t, 13.05, 13.24));
/** The world y of the ground under the bird's feet. */
export const FEET_Y = 1098;

export interface View { readonly x: number; readonly y: number; readonly zoom: number }
const cam = (keys: readonly (readonly [number, number])[]): readonly Key[] => keys.map(([t, at], i) => (i === 0 || i === keys.length - 1 ? { t, at, rate: 0 } : { t, at, rate: 0 }));
const CAM_X = cam([[0, 540], [4.6, 540], [6.6, 420], [7.7, 440], [9, 817], [12.1, 817], [12.85, 660], [13.3, 540], [LOOP_S, 540]]);
const CAM_Y = cam([[0, 800], [7.7, 800], [9, 880], [12.1, 880], [13.3, 800], [LOOP_S, 800]]);
const CAM_Z = cam([[0, 1], [FAN_AT, 1], [FAN_AT + 0.25, 0.94], [3.6, 0.94], [4.7, 1.02], [7.6, 1.04], [9, 0.95], [12.1, 0.95], [12.8, 1], [13.1, 0.95], [LOOP_S, 1]]);
export const viewAt = (t: number): View => ({ x: curveAt(CAM_X, t).at, y: curveAt(CAM_Y, t).at, zoom: curveAt(CAM_Z, t).at });

export function shakeAt(t: number): Pt {
  const jolts = [{ at: FAN_AT + 0.1, amp: 18 }, ...GULPS.map((g) => ({ at: g + 0.2, amp: 8 })), { at: SNAP_AT, amp: 16 }, { at: SNEEZE_AT + 0.02, amp: 24 }];
  return jolts.reduce<Pt>((sum, j) => {
    const s = t - j.at;
    if (s < 0 || s > 0.35) return sum;
    const amp = j.amp * (1 - s / 0.35) ** 2;
    return { x: sum.x + amp * Math.sin(s * 115), y: sum.y + amp * 0.7 * Math.cos(s * 140) };
  }, { x: 0, y: 0 });
}
export { lerp, ramp };
