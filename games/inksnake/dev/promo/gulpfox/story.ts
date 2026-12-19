import { curveAt, type Key, ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';

/**
 * "How did that fit a whole fox", a dry-season savanna edge at midday: an
 * African rock python and a red fox (the game's chapter 2 boss,
 * art/chapters/barrensFoxArt.ts, walked round to a side view), the
 * gulpkrat short's beats. Gripped by the head and shoulders, the fox braces
 * on its long black-stockinged legs and scrabbles back before each heave;
 * it goes down head first, the bushy white-tipped brush last:
 *
 *   0     frame 1: the jaws round its head and shoulders, legs braced, the brush out behind; "fits or not?"
 *   0.75  the bite lands
 *   1.9   heave, 2.8 heave, 3.65 heave: each one after it scrabbles back with its hind legs
 *   4.25  only the hind legs and the brush are left; the legs' last kick
 *   4.3   the brush is slurped in, the white tip last (4.55 the slurp)
 *   4.9   GULP: the jaws snap shut, a fox-shaped lump
 *   5.05  "how did THAT fit"
 *   5.6   "Bigger!"; 6.05 the tongue flicks
 *   6.4   the camera pulls back; the python crawls on, digesting
 *   8.0   the next fox trots in; 9.0 it crouches, ears pricked; 9.35 the high mousing pounce (the fact line)
 *   9.45  the side view comes back (a cut, as at 6.65); 9.6 the python lifts its head to strike
 *   10.0  the fox lands, nose down; 10.05 it looks up, "!"
 *   11.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1 over the camera's zoom; the path is
 * the hen short's (gulphen/path.ts), the fox's nose at u = 0, its body along u > 0.
 */
export const LOOP_S = 12;

export const BITE_AT = 0.75;
export const HEAVES = [1.9, 2.8, 3.65] as const;
/** Each heave comes right after it scrabbles back: the hind feet dig in this long before it. */
export const KICK_LEAD = 0.42;
export const KICK_AT = 4.25;
export const SLURP_FROM = 4.3;
export const SLURP_AT = 4.55;
export const GULP_AT = 4.9;
export const SPURT = 5.6;
export const NEXT_AT = 8;
export const CROUCH_AT = 9.0;
export const LEAP_AT = 9.35;
export const REAR_AT = 9.6;
export const FREEZE_AT = 10.0;
export const SPOT_AT = 10.05;
export const STRIKE_AT = 11.55;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

/** The python's neck and its jaws' length: a python's long head. */
export const NECK_W = 92;
export const BODY_LEN = 3400;
export const JAW = 240;
/** The jaws gape longer for the strike, drawn in to the head's own length once they've bitten. */
const JAW_STRIKE = 310;
const SKIN = 8;

/** The fox is drawn this much bigger than the sizes below (world units at 1). */
export const FOX_K = 1;

/**
 * The red fox side on, about its axis, nose (0) to rump: how far above and
 * below it. A long, narrow muzzle rising at the stop to a broad crown, the
 * neck slim on top and deep in the throat, a deep chest behind the
 * shoulders, the belly tucked up at the waist, the haunch, a round rump.
 */
const FOX_KNOTS_1: readonly (readonly [number, number, number])[] = [
  [0, 6, 6], [14, 14, 11], [50, 22, 18], [86, 36, 28], [118, 56, 40], [150, 64, 50], [180, 60, 56],
  [212, 54, 68], [250, 62, 92], [295, 82, 116], [340, 86, 122], [390, 82, 112], [440, 76, 88], [490, 74, 64],
  [540, 80, 62], [590, 92, 74], [640, 96, 84], [680, 82, 72], [708, 50, 44], [722, 16, 14], [728, 2, 2],
];
const FOX_KNOTS = FOX_KNOTS_1.map(([a, t, b]) => [a * FOX_K, t * FOX_K, b * FOX_K] as const);
export const FOX_LEN = 728 * FOX_K;
/** Where the brush grows from along the axis, and its length: about seven tenths of the head and body. */
export const TAIL_ROOT = 700 * FOX_K;
export const TAIL_LEN = 520 * FOX_K;

function knot(a: number, side: 1 | 2): number {
  if (a <= 0 || a >= FOX_LEN) return 0;
  for (let i = 1; i < FOX_KNOTS.length; i++) {
    const k1 = FOX_KNOTS[i]!;
    if (a > k1[0]) continue;
    const k0 = FOX_KNOTS[i - 1]!;
    const s = (a - k0[0]) / (k1[0] - k0[0]);
    return k0[side] + (k1[side] - k0[side]) * (1 - Math.cos(Math.PI * s)) * 0.5;
  }
  return 0;
}
export const foxTop = (a: number): number => knot(a, 1);
export const foxBottom = (a: number): number => knot(a, 2);

/** The rim where frame 1 finds the jaws: round its shoulders, the whole head inside. */
export const RIM_0 = 250 * FOX_K;
/** The widest gape, mid-strike, before the jaws close on it. */
const FRAME_ONE_GAPE = 200 * FOX_K;
/** The rim on the fox once it's whole inside: the lump lies just behind the hinges. */
export const RIM_FULL = FOX_LEN + JAW + 60;
const WAIT_RIM = -190;

// ---------------------------------------------------------------- the head along the path

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 120 },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: RIM_FULL, rate: 0 },
  { t: 7.4, at: RIM_FULL + 260 },
  { t: 9.45, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
const BITE_RIM = 300 * FOX_K;
const BITE: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 120 },
  { t: BITE_AT, at: BITE_RIM, rate: 0 },
];
const HEAVE_STEPS = [100 * FOX_K, 100 * FOX_K, 110 * FOX_K] as const;
/** Over the hind feet as they trail, then on along the tail as it's slurped. */
const FEET_STEP = 90 * FOX_K;
const TAIL_STEP = 25;
/** The rim just before the gulp: after the heaves, the hind feet and a little of the tail. */
const PRE_GULP = BITE_RIM + HEAVE_STEPS[0] + HEAVE_STEPS[1] + HEAVE_STEPS[2] + FEET_STEP + TAIL_STEP;

/** Where the rim of the mouth is along the path (and along the fox, while it swallows). */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  HEAVES.forEach((h, i) => (r += HEAVE_STEPS[i]! * ramp(t, h, h + (i === 2 ? 0.34 : 0.25))));
  // Knocked back a little by each kick, just before the heave.
  for (const h of HEAVES) r -= 14 * window01(t, h - KICK_LEAD, h + 0.05, 0.2);
  r += FEET_STEP * ramp(t, 3.95, KICK_AT + 0.05) + TAIL_STEP * ramp(t, SLURP_FROM, GULP_AT - 0.05);
  return r + (RIM_FULL - PRE_GULP) * ramp(t, GULP_AT - 0.05, GULP_AT + 0.1);
}

/** The rim on the meal, for reading the lump: stays put once it's whole inside. */
export const mealRim = (t: number): number => Math.min(RIM_FULL, t < NEXT_AT ? headU(t) : RIM_FULL);

/** How much of the tail is in the mouth: what the rim has passed, then the slurp, faster and faster. */
export function tailIn(t: number): number {
  if (t >= GULP_AT || t < 0) return t >= GULP_AT && t < NEXT_AT ? TAIL_LEN : 0;
  const passed = Math.max(0, headU(t) - TAIL_ROOT);
  const s = Math.min(1, Math.max(0, (t - SLURP_FROM) / (GULP_AT - 0.06 - SLURP_FROM)));
  return Math.min(TAIL_LEN, passed + (TAIL_LEN - passed) * s ** 2.2);
}

export function jawWalk(t: number): number {
  return 14 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, 0.9, 3.95, 0.3);
}

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  // Wide through the strike, closing on the fox's shoulders by frame 1: there the lips already grip it.
  if (u >= -0.5 && u < 0) return FRAME_ONE_GAPE * window01(u, -0.5, 0, 0.22);
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 24 * Math.sin((Math.PI * (t - c)) / 0.2));
  return open;
}

export interface JawFrame {
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  readonly reach: number;
}

const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const withSkin = (v: number): number => v + (v > 0 ? SKIN : 0);

/** Squeezed in the gut the lump is a little shallower than the fox standing, and behind the hinges it's packed shorter (rounder). */
export const LUMP = 0.95;
export const COMPRESS = 0.74;
/** The fox's place `a` lying `d` behind the lips, with the lips at `rim` along it. */
export const lumpPlace = (rim: number, d: number): number => rim - (d <= JAW ? d : JAW + (d - JAW) / COMPRESS);

/** Rounded off at both ends in the gut, the rump as well as the head: an egg, not a box. */
const round = (a: number): number => (a <= 0 || a >= FOX_LEN ? 0 : Math.sin((Math.PI * a) / FOX_LEN) ** 0.45);
/** The ears, folded back flat against the skull in the gut, still push up two little points over the head end of the lump. */
const bump = (a: number, at: number, half: number): number => (Math.abs(a - at) < half ? Math.cos((Math.PI / 2) * ((a - at) / half)) ** 2 : 0);
const earBump = (a: number): number => 22 * FOX_K * (bump(a, 150 * FOX_K, 30 * FOX_K) + 0.8 * bump(a, 192 * FOX_K, 26 * FOX_K));
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * (withSkin(foxTop(a)) + earBump(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(foxBottom(a)));

/** The meal's size inside: whole until it digests away. */
export const lumpSize = (t: number): number => {
  if (t >= 9.5) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.14 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  // From nothing on frame 1 (as at the loop's end), so the seam matches.
  return pop * ramp(t, 0, 0.4) * (1 - ramp(t, 7.3, 9.5));
};

/** The hips, along the axis: past them the jaws hold open round the trailing hind feet, below the axis. */
export const HIP_A = 600 * FOX_K;
const feetGape = (rim: number, t: number): number => (t < GULP_AT ? window01(rim, HIP_A + 40 * FOX_K, HIP_A + 300 * FOX_K, 50) : 0);
const tailGape = (t: number): number => (t > 4.1 && t < GULP_AT - 0.02 ? 26 + 6 * Math.sin(t * 40) : 0);

export function jawLen(t: number): number {
  const u = seam(t);
  return JAW + (JAW_STRIKE - JAW) * window01(u, -0.6, 0, 0.25);
}

export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  // Through the strike the lips close onto the next fox as they reach it: its outline at the rim, one period on.
  const rim = seam(t) < 0 && t > 8 ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? headU(t) : FOX_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const feet = feetGape(rim, t);
  const tail = tailGape(t);
  const tipTop = Math.max(free, 40 * feet, tail, swallowing ? withSkin(foxTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, 130 * feet, tail, swallowing ? withSkin(foxBottom(rim - walk)) : 0);
  const len = jawLen(t);
  let reach = len;
  let hingeTop = NECK_W / 2;
  let hingeBottom = NECK_W / 2;
  const size = lumpSize(t);
  for (let i = 0; i < 3; i++) {
    const a = lumpPlace(mealRim(t), reach);
    hingeTop = swellTop(a, size);
    hingeBottom = swellBottom(a, size);
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeBottom));
    reach = Math.sqrt(Math.max(len * len * 0.3, len * len - rise * rise));
  }
  return { tipTop, tipBottom, hingeTop, hingeBottom, reach };
}

/** How far it has lifted its head to strike, 0 .. 1: up from the crawl's end, down into the strike. */
export const rearAt = (t: number): number => ramp(t, REAR_AT, REAR_AT + 0.35) * (1 - ramp(t, 11.25, STRIKE_AT));
/** World units the head is lifted at full rear, and how much of the body behind it comes up. */
export const LIFT = 150;
export const LIFT_REACH = 520;

/**
 * Side on for the swallow, the game's top-down head over the crawl, side on
 * again as it lifts its head to strike. Each switch is a cut on one frame,
 * never a crossfade: half see-through, the two heads and their two necks
 * showed at once and the head looked pasted on.
 */
export const TOP_VIEW_AT = 6.65;
export const SIDE_VIEW_AT = 9.45;
export const sideView = (t: number): number => (t >= TOP_VIEW_AT && t < SIDE_VIEW_AT ? 0 : 1);

export type EyeState = 'open' | 'squeeze' | 'happy';
/** Squeezed shut with the effort of each heave, and through the slurp. */
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h) => t > h - KICK_LEAD + 0.08 && t < h + 0.4)) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  return t >= GULP_AT + 0.3 && t < 6.2 ? 'happy' : 'open';
}

export function tongue(t: number): number {
  for (const s of [6.05, 6.32, 9.2, 9.5]) if (t >= s && t < s + 0.24) return Math.sin(((t - s) / 0.24) * Math.PI);
  return 0;
}

/** The kick of the big hind feet before each heave and the last one at KICK_AT: 0 .. 1 .. 0, forward and back. */
export function kickAt(t: number): number {
  const one = (at: number, len: number): number => (t > at && t < at + len ? Math.sin((Math.PI * (t - at)) / len) : 0);
  return Math.max(...HEAVES.map((h) => one(h - KICK_LEAD, 0.4)), one(KICK_AT - 0.2, 0.32));
}

/** Used by the test: where the head is on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
