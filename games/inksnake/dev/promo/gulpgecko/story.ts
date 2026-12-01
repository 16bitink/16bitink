import { curveAt, type Key, ramp, window01 } from '../short';
import { pathAt, PERIOD } from './path';
import { GECKO_LEN, geckoBottom, geckoTop, skinBottom, skinTop } from './shape';

/**
 * "How did that fit a whole gecko": chapter 5's paradise flying snake on a
 * mossy branch, seen side on, the series' beats (../gulpcapy/story.ts) with
 * a tokay that will NOT let go of the bark:
 *
 *   0     frame 1: the jaws round the tokay's head and shoulders, its toes still gripping, its "!"
 *   0.75  the bite lands; the snake pulls back, the tokay stretches out, every foot stuck fast
 *   1.5   the front toes peel off the bark one by one: pop pop pop pop pop
 *   1.9   heave: the front feet come free, the jaws walk on over the shoulders
 *   2.45  the hind toes peel off, pop by pop; 2.8 heave: free, the jaws walk on
 *   3.65  heave: over the hips, the legs folding back
 *   4.25  only the banded tail is left; it curls once
 *   4.55  the tail is slurped in, last
 *   4.9   GULP: the jaws snap shut, a gecko-shaped lump, "+30"
 *   5.05  "how did THAT fit"; 5.6 "Bigger!"; 6.05 the tongue flicks
 *   6.4   the camera pulls back; the snake crawls on along the branch, digesting
 *   8.0   the next tokay walks down the branch; 10.1 it stops and grips;
 *   11.0  it lifts its head; 11.35 "!"; 11.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1 (path.ts); gecko places `a` are
 * world units back from its snout (shape.ts). The rim is where the jaws'
 * tips are along the gecko; the gecko itself is dragged towards the snake
 * by `drag` while its feet hold, so the head is at path u = rim − drag.
 */
export const LOOP_S = 12;

export const BITE_AT = 0.75;
export const HEAVES = [1.9, 2.8, 3.65] as const;
export const KICK_AT = 4.25;
export const SLURP_AT = 4.55;
export const GULP_AT = 4.9;
export const SPURT = 5.6;
export const NEXT_AT = 8;
export const GRIP_AT = 10.1;
export const LOOK_UP_AT = 11;
export const SPOT_AT = 11.35;
export const STRIKE_AT = 11.55;

/** When each foot's five toes pop off the bark, front to back, and when the foot is free. */
const popRun = (from: number, gap: number): readonly number[] => Array.from({ length: 5 }, (_, i) => from + i * gap);
export const POPS = {
  foreNear: popRun(1.5, 0.075),
  foreFar: popRun(1.6, 0.06),
  hindNear: popRun(2.42, 0.075),
  hindFar: popRun(2.5, 0.06),
} as const;
export const FREE_AT = { foreNear: HEAVES[0], foreFar: HEAVES[0], hindNear: HEAVES[1], hindFar: HEAVES[1] } as const;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

/** The flying snake's body width (slender), its length, and its jaws' length. */
export const NECK_W = 64;
export const BODY_LEN = 2400;
const JAW = 300;
const JAW_SWALLOW = 240;
const SKIN = 7;

/** The rim where frame 1 finds the jaws: round its head, its shoulders just behind the lips. */
export const RIM_0 = 196;
/** How wide the jaws gape on frame 1: the upper high over the crown, the lower slid in under the chin, along the bark. */
const GAPE_TOP = 178;
const GAPE_BOTTOM = 80;
export const RIM_FULL = GECKO_LEN + 260;
const WAIT_RIM = -190;

// ---------------------------------------------------------------- the pull, and the jaws along the gecko

/** How far the tokay is dragged towards the snake while its feet hold, then where it stays. */
const DRAG: readonly Key[] = [
  { t: BITE_AT, at: 0, rate: 0 },
  { t: 1.4, at: 36, rate: 0 },
  { t: HEAVES[0] - 0.02, at: 38, rate: 0 },
  { t: HEAVES[0] + 0.14, at: 52, rate: 0 },
  { t: 2.4, at: 58, rate: 0 },
  { t: HEAVES[1] - 0.02, at: 60, rate: 0 },
  { t: HEAVES[1] + 0.12, at: 66, rate: 0 },
];
/** The tokay's drag at t: none for the next one. */
export function drag(t: number): number {
  if (t >= NEXT_AT) return 0;
  const strain = window01(t, 1.1, HEAVES[1], 0.15) * 2.2 * Math.sin(2 * Math.PI * 13 * t);
  return curveAt(DRAG, t).at + strain;
}

const RIM_KEYS: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 90 },
  { t: BITE_AT, at: 214, rate: 0 },
  { t: HEAVES[0], at: 218, rate: 0 },
  { t: HEAVES[0] + 0.32, at: 320, rate: 0 },
  { t: HEAVES[1], at: 326, rate: 0 },
  { t: HEAVES[1] + 0.34, at: 470, rate: 0 },
  { t: HEAVES[2], at: 478, rate: 0 },
  { t: HEAVES[2] + 0.36, at: 560, rate: 0 },
  { t: SLURP_AT, at: 570, rate: 0 },
  { t: GULP_AT - 0.04, at: 780, rate: 500 },
  { t: GULP_AT + 0.1, at: RIM_FULL, rate: 0 },
];

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 90 },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: RIM_FULL - 66, rate: 0 },
  { t: 7.4, at: RIM_FULL + 140 },
  { t: 10.1, at: PERIOD + WAIT_RIM - 110 },
  { t: 11, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];

/** Where the jaws' tips are along the gecko while swallowing (its `a`). */
export const rimOn = (t: number): number => curveAt(RIM_KEYS, t).at;

/** Where the head is along the path, u. */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  return rimOn(t) - drag(t);
}

/** The rim on the meal, for reading the lump: stays put once the meal is whole inside. */
export const mealRim = (t: number): number => (t < 6.5 ? Math.min(RIM_FULL, rimOn(t)) : RIM_FULL);

/** The jaws walking: each side's rim leads in turn (world units, upper + / lower −). */
export function jawWalk(t: number): number {
  return 12 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, HEAVES[0], GULP_AT - 0.2, 0.3);
}

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): { readonly top: number; readonly bottom: number } {
  const u = seam(t);
  if (u >= -0.5 && u < 0.7) {
    const k = Math.min(ramp(u, -0.5, -0.02), 1 - ramp(u, 0.2, BITE_AT));
    return { top: GAPE_TOP * k, bottom: GAPE_BOTTOM * k };
  }
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 16 * Math.sin((Math.PI * (t - c)) / 0.2));
  return { top: open, bottom: open };
}

export interface JawFrame {
  /** Half openings at the tips and at the hinges, above and below the axis. */
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  /** How far behind the rim the hinges are, along the axis. */
  readonly reach: number;
}

const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const withSkin = (v: number): number => v + (v > 0 ? SKIN : 0);

/** The body's half widths at gecko place `a` for a meal scaled `size`. */
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, size * withSkin(skinTop(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, size * withSkin(skinBottom(a)));

/** The meal's size inside: whole until it digests away. */
export const lumpSize = (t: number): number => {
  if (t >= 9.5) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.16 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  return pop * (1 - ramp(t, 7.3, 9.5));
};

/** The jaws' length: long and gaping for the strike, drawn in to the head's own length once they've bitten. */
export function jawLen(t: number): number {
  const u = seam(t);
  return JAW_SWALLOW + (JAW - JAW_SWALLOW) * (u < 0 ? ramp(u, -1.2, -0.5) : 1 - ramp(u, 0.4, 1.6));
}

/** The jaws still round the tail's base as it goes in, the tail curling. */
const tailGape = (rim: number, t: number): number => (t < GULP_AT ? window01(rim, 540, 720, 40) : 0);

/** The jaws as they sit on the meal at time t. */
export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  const rim = seam(t) < 0 && t > NEXT_AT ? 0 : t < GULP_AT + 0.4 ? rimOn(t) : GECKO_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const tail = tailGape(rim, t);
  const tipTop = Math.max(free.top, 34 * tail, swallowing ? withSkin(geckoTop(rim + walk)) : 0);
  const tipBottom = Math.max(free.bottom, 30 * tail, swallowing ? withSkin(geckoBottom(rim - walk)) : 0);
  const len = jawLen(t);
  let reach = len;
  let hingeTop = NECK_W / 2;
  let hingeBottom = NECK_W / 2;
  const size = lumpSize(t);
  for (let i = 0; i < 3; i++) {
    const a = mealRim(t) - reach;
    hingeTop = swellTop(a, size);
    hingeBottom = swellBottom(a, size);
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeBottom));
    reach = Math.sqrt(Math.max(len * len * 0.3, len * len - rise * rise));
  }
  return { tipTop, tipBottom, hingeTop, hingeBottom, reach };
}

export type EyeState = 'open' | 'squeeze' | 'happy';
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h) => t > h - 0.05 && t < h + 0.4)) return 'squeeze';
  if (t > 1.05 && t < 1.45) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  return t >= GULP_AT + 0.3 && t < 6.2 ? 'happy' : 'open';
}

/** The tongue, 0 in .. 1 out. */
export function tongue(t: number): number {
  for (const s of [6.05, 6.32, 10.55, 10.85]) if (t >= s && t < s + 0.24) return Math.sin(((t - s) / 0.24) * Math.PI);
  return 0;
}

/** Only the tail still sticking out (for the audio and the tests). */
export const onlyTailLeft = (t: number): boolean => rimOn(t) >= 500 && t < GULP_AT;

/** Used by the test: where the head is on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
