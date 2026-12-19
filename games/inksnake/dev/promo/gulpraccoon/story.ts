import { curveAt, type Key, ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';

/**
 * "How did that fit a whole raccoon", a Florida Everglades sawgrass marsh:
 * a Burmese python (invasive there since the 1980s–2000s) and a raccoon,
 * the gulprat short's beats on gulpkrat's hoodless rig. The joke is the
 * raccoon's bulk: well over twice as deep as the python's neck, its masked
 * face looking out of the gape on frame 1. It goes down head first, its
 * hands paddling, its ringed bushy tail last:
 *
 *   0     frame 1: the jaws round its head and shoulders, its masked face in the gape, "fits or not?"
 *   0.75  the bite lands; its hands paddle at the air
 *   1.9   heave, 2.8 heave, 3.65 heave: the jaws walk on over its humped back
 *   4.25  only the hind feet and the tail are left; the feet's last kick
 *   4.3   the ringed tail is slurped in, its black tip last (4.55 the slurp)
 *   4.9   GULP: the jaws snap shut, a raccoon-shaped lump (ears, humped back)
 *   5.05  "how did THAT fit"; 5.6 "Bigger!"
 *   6.5   the camera pulls back; the python crawls on, digesting; the fact line
 *   8.0   the next raccoon ambles in over the marsh
 *   9.45  the side view comes back (a cut, as at 6.65); 9.6 the python lifts its head to strike
 *   10.0  the raccoon freezes mid-step; 10.05 "!"
 *   9.6–11.0 the comment badge: Dewy, "what should it swallow next?"
 *   11.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1 over the camera's zoom; the path is
 * the hen short's (gulphen/path.ts), the raccoon's nose at u = 0, its body along u > 0.
 */
export const LOOP_S = 12;

export const BITE_AT = 0.75;
export const HEAVES = [1.9, 2.8, 3.65] as const;
export const KICK_AT = 4.25;
export const SLURP_FROM = 4.3;
export const SLURP_AT = 4.55;
export const GULP_AT = 4.9;
export const SPURT = 5.6;
export const NEXT_AT = 8;
export const REAR_AT = 9.6;
export const FREEZE_AT = 10.0;
export const SPOT_AT = 10.05;
export const STRIKE_AT = 11.55;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

/** The python's neck and its jaws' length. */
export const NECK_W = 104;
export const BODY_LEN = 3400;
export const JAW = 250;
/** The jaws gape longer for the strike, drawn in to the head's own length once they've bitten. */
const JAW_STRIKE = 320;
const SKIN = 8;

/**
 * The raccoon side on, about its axis, nose (0) to rump: how far above and
 * below it. A short pointed muzzle, a broad head, a thick neck, a chest that
 * deepens back from the shoulders, then the raccoon's hunched back arching
 * to its highest over the hips, the belly tucked up in front of the hind
 * legs and a full, round rump sloping down to the tail.
 */
export const RAC_K = 1.25;
// Drawn on the path's 14° nose-up tilt, so the back climbs steeply to read as an arch, not a level box.
const RAC_KNOTS_1: readonly (readonly [number, number, number])[] = [
  [0, 9, 9], [14, 20, 17], [40, 34, 28], [80, 56, 44], [120, 76, 54], [160, 86, 60], [200, 82, 62], [240, 86, 72],
  [290, 102, 88], [350, 128, 96], [410, 152, 98], [470, 166, 90], [520, 162, 78], [565, 146, 60], [600, 118, 42],
  [624, 78, 22], [637, 32, 8], [640, 2, 2],
];
const RAC_KNOTS = RAC_KNOTS_1.map(([a, t, b]) => [a * RAC_K, t * RAC_K, b * RAC_K] as const);
export const RAC_LEN = 640 * RAC_K;
/** Where the tail grows from along the axis, and its length: a raccoon's tail is about half its head and body. */
export const TAIL_ROOT = 606 * RAC_K;
export const TAIL_LEN = 380 * RAC_K;

function knot(a: number, side: 1 | 2): number {
  if (a <= 0 || a >= RAC_LEN) return 0;
  for (let i = 1; i < RAC_KNOTS.length; i++) {
    const k1 = RAC_KNOTS[i]!;
    if (a > k1[0]) continue;
    const k0 = RAC_KNOTS[i - 1]!;
    const s = (a - k0[0]) / (k1[0] - k0[0]);
    return k0[side] + (k1[side] - k0[side]) * (1 - Math.cos(Math.PI * s)) * 0.5;
  }
  return 0;
}
export const racTop = (a: number): number => knot(a, 1);
export const racBottom = (a: number): number => knot(a, 2);

/** Its two round ears stand up off the back of the head here (world units along the axis), this high above the crown. */
export const EAR_A = 168 * RAC_K;
export const EAR_H = 24 * RAC_K;
/** In the gut the ears press up through the skin more than the body's squeeze would leave them. */
const EAR_LUMP = 1.15;
/** And the neck pinches in between the head and the shoulders, so the head reads as a head. */
const neckDip = (a: number): number => 1 - 0.1 * Math.exp(-(((a - 222 * RAC_K) / (55 * RAC_K)) ** 2));
/** The ears' bump on the lump's top: one low, smooth swell where the round ears press up through the skin. */
const earBump = (a: number): number => EAR_H * Math.exp(-(((a - EAR_A + 10 * RAC_K) / (52 * RAC_K)) ** 2));

/** The rim where frame 1 finds the jaws: round its shoulders, its head in the gape. */
export const RIM_0 = 205 * RAC_K;
/** The widest gape, mid-strike, before the jaws close on it. */
const FRAME_ONE_GAPE = 230;
/** The rim on the rat once it's whole inside: the lump lies just behind the hinges. */
export const RIM_FULL = RAC_LEN + JAW + 60;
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
const BITE_RIM = 245 * RAC_K;
const BITE: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 120 },
  { t: BITE_AT, at: BITE_RIM, rate: 0 },
];
const HEAVE_STEPS = [125 * RAC_K, 125 * RAC_K, 135 * RAC_K] as const;
const FEET_STEP = 90 * RAC_K;
const TAIL_STEP = 25;
/** The rim just before the gulp: after the heaves, the hind feet and a little of the tail. */
const PRE_GULP = BITE_RIM + HEAVE_STEPS[0] + HEAVE_STEPS[1] + HEAVE_STEPS[2] + FEET_STEP + TAIL_STEP;

/** Where the rim of the mouth is along the path (and along the rat, while it swallows). */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  HEAVES.forEach((h, i) => (r += HEAVE_STEPS[i]! * ramp(t, h, h + (i === 2 ? 0.34 : 0.25))));
  for (const h of HEAVES) r -= 10 * window01(t, h - 0.45, h + 0.1, 0.25);
  // Over the hind feet, then a little on along the tail as it's slurped.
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
  return 18 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, 0.9, 3.95, 0.3);
}

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  // Wide through the strike, closing on the rat's shoulders by frame 1: there the lips already grip it.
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

/** Squeezed in the gut the lump is a little shallower than the rat standing, and behind the hinges it's packed shorter (rounder). */
const LUMP = 0.74;
const COMPRESS = 0.66;
/** The rat's place `a` lying `d` behind the lips, with the lips at `rim` along it. */
export const lumpPlace = (rim: number, d: number): number => rim - (d <= JAW ? d : JAW + (d - JAW) / COMPRESS);

/** Rounded off at both ends in the gut, the rump as well as the head: a smooth egg, not a box. */
const round = (a: number): number => (a <= 0 || a >= RAC_LEN ? 0 : Math.sin((Math.PI * a) / RAC_LEN) ** 0.55 * neckDip(a));
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(racTop(a) + EAR_LUMP * earBump(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(racBottom(a)));

/** The meal's size inside: whole until it digests away. */
export const lumpSize = (t: number): number => {
  if (t >= 9.5) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.14 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  // From nothing on frame 1 (as at the loop's end), so the seam matches.
  return pop * ramp(t, 0, 0.4) * (1 - ramp(t, 7.3, 9.5));
};

/** The jaws held round the trailing hind feet (below the axis) as they go in, then round the tail. */
const feetGape = (rim: number, t: number): number => (t < GULP_AT ? window01(rim, 560 * RAC_K, 760 * RAC_K, 50) : 0);
/** Round the bushy tail as it's slurped: as thick as the tail where it passes the lips. */
const tailGape = (t: number): number => (t > 4.1 && t < GULP_AT - 0.02 ? 30 * RAC_K * (1 - 0.3 * ramp(t, SLURP_FROM, GULP_AT)) + 5 * Math.sin(t * 40) : 0);

export function jawLen(t: number): number {
  const u = seam(t);
  return JAW + (JAW_STRIKE - JAW) * window01(u, -0.6, 0, 0.25);
}

export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  // Through the strike the lips close onto the next rat as they reach it: its outline at the rim, one period on.
  const rim = seam(t) < 0 && t > 8 ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? headU(t) : RAC_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const feet = feetGape(rim, t);
  const tail = tailGape(t);
  const tipTop = Math.max(free, 40 * feet, tail, swallowing ? withSkin(racTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, 120 * feet, tail, swallowing ? withSkin(racBottom(rim - walk)) : 0);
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

/**
 * Whether the jaws are gripping a meal (1) or gaping free (0): all through
 * the swallow, and from the last instant of the strike, as they close on
 * the next raccoon. Gripping, the mouth shows only shadow round the meal.
 */
export const gripAt = (t: number): number => (seam(t) >= 0 ? (t < GULP_AT ? 1 : 0) : ramp(seam(t), -0.12, -0.02));

/** How far it has reared, 0 .. 1: up from the crawl's end, down into the strike. */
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
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h) => t > h - 0.05 && t < h + 0.4)) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  return t >= GULP_AT + 0.3 && t < 6.2 ? 'happy' : 'open';
}

export function tongue(t: number): number {
  for (const s of [6.05, 6.32, 9.2, 9.5]) if (t >= s && t < s + 0.24) return Math.sin(((t - s) / 0.24) * Math.PI);
  return 0;
}

/** Used by the test: where the head is on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
