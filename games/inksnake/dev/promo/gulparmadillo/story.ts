import { curveAt, type Key, ramp, window01 } from '../short';
import { ARM_LEN, armBottom, armTop, BAND_TO, BAND_W, BANDS, ridge } from './meal';

/**
 * "How Did That Fit A Whole Armadillo?!": dusk at the edge of a Central
 * American forest, a boa constrictor and a nine-banded armadillo whose
 * armour is too hard to hold and whose famous startle jump does the rest:
 *
 *   0     frame 1: the jaws wedged on its shoulders, head and ears inside
 *   0.7   the boa lunges, right over the shell to the last band
 *   1.55  and slips back off: clonk, one for each of the nine bands
 *   3.05  plop, off the snout; 3.4 "!" ; 3.65 BOING, straight up, the camera after it
 *   4.3   it hangs in the night sky, legs out, 3-4 ft up by the ruler
 *   5.8   a falling whistle, nose first; 6.5 it lands in the open mouth
 *   6.9   "delivery."
 *   8     the lump with nine ridges, and the fact; 9.25 one muffled boing, the boa's eyes go wide
 *   10.75 boing, boing, 11.75 off the ground
 *   12.35 out it pops, cross, and 12.98 the jaws clamp on again: frame 1.
 */
export const LOOP_S = 13.5;

export const LUNGE_AT = 0.7;
export const CLONK_FROM = 1.55;
export const CLONK_STEP = 0.145;
/** One clonk for each band, from the hips to the shoulder. */
export const CLONKS: readonly number[] = Array.from({ length: BANDS }, (_, k) => CLONK_FROM + k * CLONK_STEP);
export const OFF_AT = 3.05;
export const ALARM_AT = 3.38;
export const BOING_AT = 3.65;
/** Hanging at the top of its jump, till it notices. */
export const APEX_AT = 4.3;
export const FALL_AT = 5.8;
export const WHISTLE_AT = FALL_AT;
export const LAND_AT = 6.5;
/** The weight of it swings the boa's head down onto the ground, half the meal still outside. */
export const THUD_AT = 6.78;
export const GULP_AT = 7.12;
export const REST_AT = 7.62;

export interface Hop {
  readonly at: number;
  readonly dur: number;
  /** How high the lump flies, and how much of that the whole snake does, px. */
  readonly up: number;
  readonly all: number;
}
export const HOPS: readonly Hop[] = [
  { at: 9.25, dur: 0.42, up: 95, all: 0 },
  { at: 10.75, dur: 0.38, up: 110, all: 0 },
  { at: 11.2, dur: 0.46, up: 160, all: 70 },
  { at: 11.75, dur: 0.56, up: 150, all: 190 },
];
export const POP_AT = 12.35;
export const POP_END = 12.85;
/** The jaws snap shut on it again. */
export const REGRIP_AT = 12.98;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

// ---------------------------------------------------------------- sizes

export const NECK_W = 112;
export const JAW = 240;
const SKIN = 7;
export const GROUND_Y = 1046;
/** The meal's axis when it stands, and its nose there. */
export const AXIS_Y = GROUND_Y - 166;
export const NOSE_X = 782;

/** The lips' place on frame 1: stretched against the front edge of the shell, head and ears inside. */
export const RIM_0 = 274;
/** Popped out: the lips round its snout, the eye outside. */
export const RIM_OUT = 70;
/** The deepest the lunge gets: over the last band. */
export const RIM_LUNGE = BAND_TO + 4;
/** Whole inside, the lump lying behind the jaws. */
export const RIM_FULL = 975;
/** Landed on its nose, wedged at the shoulders. */
const RIM_LANDED = 292;
const RIM_OFF = -70;

// ---------------------------------------------------------------- the lips along the meal

const tug = (t: number): number => 9 * Math.sin(2 * Math.PI * 3 * t) * window01(t, 0.05, LUNGE_AT, 0.15);

function slipRim(t: number): number {
  const steps = CLONKS.reduce((r, c) => r - BAND_W * ramp(t, c - 0.05, c + 0.02), RIM_LUNGE);
  const after = CLONKS[BANDS - 1]! + 0.06;
  const s = Math.min(1, Math.max(0, (t - after) / (OFF_AT - after)));
  return steps + (RIM_OFF - (RIM_LUNGE - BANDS * BAND_W)) * s ** 1.6;
}

const POP_RIM: readonly Key[] = [
  { t: POP_AT, at: RIM_FULL, rate: -300 },
  { t: POP_AT + 0.34, at: 210, rate: -1100 },
  { t: POP_END, at: RIM_OUT, rate: 0 },
  { t: REGRIP_AT, at: RIM_OUT - 8, rate: 0 },
  { t: REGRIP_AT + 0.16, at: RIM_0 + 12, rate: 0 },
  { t: REGRIP_AT + 0.32, at: RIM_0, rate: 0 },
];

/** Where the lips are along the meal (its nose 0); negative while it is still short of them, null while it's nowhere near. */
export function rimAt(t: number): number | null {
  if (t < LUNGE_AT) return RIM_0 + tug(t);
  if (t < CLONK_FROM - 0.05) return RIM_0 + (RIM_LUNGE - RIM_0) * ramp(t, LUNGE_AT, LUNGE_AT + 0.42);
  if (t < OFF_AT) return slipRim(t);
  if (t < LAND_AT) return null;
  if (t < GULP_AT - 0.12) return RIM_LANDED * (1 - (1 - Math.min(1, (t - LAND_AT) / 0.12)) ** 2);
  if (t < POP_AT) return RIM_LANDED + (RIM_FULL - RIM_LANDED) * ramp(t, GULP_AT - 0.12, GULP_AT + 0.12);
  return curveAt(POP_RIM, t).at;
}

/** What the meal is doing: held or standing on the ground, in the air, in the mouth, inside, or on its way out. */
export type Phase = 'ground' | 'air' | 'mouth' | 'inside' | 'out';
export function phaseAt(t: number): Phase {
  if (t < BOING_AT) return 'ground';
  if (t < LAND_AT) return 'air';
  if (t < GULP_AT + 0.1) return 'mouth';
  return t < POP_AT ? 'inside' : 'out';
}

/** The armadillo's nose while it stands: dragged a little into the lunge, let back as the jaws slip. */
export const noseX = (t: number): number =>
  t > POP_AT ? NOSE_X : NOSE_X + 70 * (ramp(t, LUNGE_AT, LUNGE_AT + 0.42) - ramp(t, CLONK_FROM, OFF_AT)) - 30 * ramp(t, OFF_AT - 0.1, OFF_AT + 0.1) + tug(t);

// ---------------------------------------------------------------- the jump

/** How high it jumps, px: about a metre next to its own length. */
export const HANG_H = 1450;
/** Where the falling armadillo's middle is, up off the standing one's, as its nose meets the lips. */
const CATCH_H = 690;
/** The height of its middle over where it stood. */
export function airHeight(t: number): number {
  if (t <= BOING_AT) return 0;
  if (t < APEX_AT) return HANG_H * (1 - (1 - (t - BOING_AT) / (APEX_AT - BOING_AT)) ** 2);
  if (t < FALL_AT) return HANG_H + 14 * Math.sin((2 * Math.PI * (t - APEX_AT)) / (FALL_AT - APEX_AT));
  return HANG_H - (HANG_H - CATCH_H) * Math.min(1, (t - FALL_AT) / (LAND_AT - FALL_AT)) ** 2;
}

// ---------------------------------------------------------------- the lump

const COMPRESS = 0.8;
/** The meal's place `a` lying `d` behind the lips when they're at `rim`: packed shorter behind the jaws. */
export const lumpPlace = (rim: number, d: number): number => rim - (d <= JAW ? d : JAW + (d - JAW) / COMPRESS);
/** How far behind the lips the meal's place `a` lies (lumpPlace the other way). */
export const lumpDepth = (rim: number, a: number): number => (rim - a <= JAW ? rim - a : JAW + (rim - a - JAW) * COMPRESS);
/** The middle of the lump at rest, behind the lips. */
export const LUMP_D = lumpDepth(RIM_FULL, ARM_LEN * 0.55);

const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const round = (a: number): number => (a <= 0 || a >= ARM_LEN ? 0 : Math.min(1, Math.sin((Math.PI * a) / ARM_LEN) * 1.35) ** 0.5);

/** Pressed out by the nine bands: ridges along the lump's back. */
const RIDGE_H = 9;

/** The gut's springiness: a jolt after the gulp and each landing, wider and flatter for a moment. */
export function jiggle(t: number): number {
  const hits = [GULP_AT, ...HOPS.map((h) => h.at + h.dur)];
  return hits.reduce((sum, h) => (t > h && t < h + 0.9 ? sum + 0.13 * Math.exp(-6 * (t - h)) * Math.sin(20 * (t - h)) : sum), 0);
}

/** 1 when the lump lies on the ground (all of it bulges up), 0 in a lifted neck (it bulges both ways). */
export const lying = (t: number): number => ramp(t, GULP_AT, REST_AT) * (1 - ramp(t, POP_AT, POP_AT + 0.3));

export function swellTop(a: number, t: number): number {
  const body = armTop(a) * round(a) * (1 - jiggle(t)) + 0.35 * lying(t) * armBottom(a) * round(a);
  return smoothMax(NECK_W / 2, body) + RIDGE_H * ridge(a);
}
export function swellBottom(a: number, t: number): number {
  return smoothMax(NECK_W / 2, armBottom(a) * round(a) * (1 - 0.6 * lying(t)) * 1.05);
}

// ---------------------------------------------------------------- the jaws

export interface JawFrame {
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  readonly reach: number;
}

const CATCH_GAPE = 168;
/** The gape with nothing in it: springing shut off the snout, a puzzled "o" at the sky, wide for the catch, a chew after. */
export function freeGape(t: number): number {
  const off = 60 * window01(t, OFF_AT - 0.1, OFF_AT + 0.55, 0.2);
  const startled = 20 * window01(t, HOPS[0]!.at + 0.04, HOPS[0]!.at + 0.75, 0.12);
  const wide = CATCH_GAPE * ramp(t, FALL_AT - 0.3, FALL_AT + 0.1) * (1 - ramp(t, LAND_AT + 0.02, LAND_AT + 0.2));
  const chew = [GULP_AT + 0.45, GULP_AT + 0.78].reduce((m, c) => (t > c && t < c + 0.2 ? 20 * Math.sin((Math.PI * (t - c)) / 0.2) : m), 0);
  const rim = rimAt(t) ?? -1000;
  const tail = 30 * window01(rim, 560, 860, 40);
  const gasp = 22 * window01(t, HOPS[1]!.at, POP_AT + 0.1, 0.12);
  return Math.max(off + startled + wide + chew + gasp, tail);
}

const withSkin = (v: number): number => (v > 0 ? v + SKIN : 0);

export function jawsAt(t: number): JawFrame {
  const rim = rimAt(t) ?? -1000;
  const free = freeGape(t);
  const tipTop = Math.max(free * 0.9, withSkin(armTop(rim)) + 5 * ridge(rim));
  const tipBottom = Math.max(free, withSkin(armBottom(rim)) * 1.12);
  const solve = (reach: number, left: number): JawFrame => {
    const a = lumpPlace(rim, reach);
    const [hingeTop, hingeBottom] = [swellTop(a, t), swellBottom(a, t)];
    if (left === 0) return { tipTop, tipBottom, hingeTop, hingeBottom, reach };
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeBottom));
    return solve(Math.sqrt(Math.max(JAW * JAW * 0.35, JAW * JAW - rise * rise)), left - 1);
  };
  return solve(JAW, 4);
}

// ---------------------------------------------------------------- faces

export type EyeState = 'open' | 'squeeze' | 'happy';
export function snakeEye(t: number): EyeState {
  if (t > LUNGE_AT + 0.05 && t < CLONK_FROM - 0.1) return 'squeeze';
  if (t > LAND_AT && t < GULP_AT + 0.35) return 'squeeze';
  return t >= GULP_AT + 0.35 && t < 8.1 ? 'happy' : 'open';
}

export function tongue(t: number): number {
  const s = [8.45, 8.72, 10.2].find((k) => t >= k && t < k + 0.26);
  return s === undefined ? 0 : Math.sin(((t - s) / 0.26) * Math.PI);
}

/** The head keeps straight as the lump lifts the neck behind it. */
export const HEAD_LEN = 270;
/** The hop's height at `d` behind the lips: the lump flies, the rest of the snake follows. */
export function hopAt(t: number, d: number): number {
  if (d >= 0 && d < HEAD_LEN) return hopAt(t, -1) + ((hopAt(t, HEAD_LEN) - hopAt(t, -1)) * d) / HEAD_LEN;
  return HOPS.reduce((y, h) => {
    const s = (t - h.at) / h.dur;
    if (s <= 0 || s >= 1) return y;
    const arc = 4 * s * (1 - s);
    return y + arc * (h.all + h.up * Math.exp(-(((d - LUMP_D) / 250) ** 2)));
  }, 0);
}
export const hopAll = (t: number): number => hopAt(t, -5000);
