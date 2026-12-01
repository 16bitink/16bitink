import { curveAt, type Key, ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';

/**
 * "How did that fit a whole giant rat", chapter 9's temple-ruin jungle floor:
 * the king cobra and a bandicoot rat (a snack of the cobra's in the game,
 * logic/chapters/junglePrey.ts), the gulphen and gulpcapy shorts' beats. The
 * joke is the rat's size: as deep as the cobra's spread hood. Frozen by the
 * hood (abilities/cobra.ts: everything near freezes), it goes down head first:
 *
 *   0     frame 1: the jaws round its head and shoulders, the hood spread, its eye wide, its "!"
 *   0.75  the bite lands; the hood folds; its hind feet paddle
 *   1.9   heave, 2.8 heave, 3.65 heave: the jaws walk on over its back
 *   4.25  only the tail is left; the feet's last kick
 *   4.3   the tail is slurped in like spaghetti, its tip last (4.55 the slurp)
 *   4.9   GULP: the jaws snap shut, a rat-shaped lump, "+12"
 *   5.05  "how did THAT fit"
 *   5.6   "Bigger!"; 6.05 the tongue flicks
 *   6.4   the camera pulls back; the cobra crawls on, digesting
 *   8.0   the next giant rat scurries in over the jungle floor
 *   9.45  the side view comes back (a cut, as at 6.65); 9.6 the cobra rears, head and neck up off the ground;
 *   9.7   its hood spreads into a broad shield; 10.0 the rat freezes mid-step; 10.05 "!"
 *   11.25 it drops out of the rear into the strike, the hood narrowing to frame 1's
 *   9.6–11.0 the comment badge: Dewy, "what should it swallow next?"
 *   11.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1 over the camera's zoom; the path is
 * the hen short's (gulphen/path.ts), the rat's nose at u = 0, its body along u > 0.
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

/** The king cobra's neck (as gulppython's) and its jaws' length. */
export const NECK_W = 104;
export const BODY_LEN = 3400;
export const JAW = 250;
/** The jaws gape longer for the strike, drawn in to the head's own length once they've bitten. */
const JAW_STRIKE = 320;
const SKIN = 8;

/**
 * The bandicoot rat side on, about its axis, nose (0) to rump: how far above
 * and below it. A pointed snout, a domed head, hardly any neck, a deep
 * barrel as deep as the spread hood, the round haunch.
 */
/** The rat is drawn this much bigger than the game's proportions, against a cobra a little slimmer than gulppython's: a GIANT rat. */
export const RAT_K = 1.25;
const RAT_KNOTS_1: readonly (readonly [number, number, number])[] = [
  [0, 9, 9], [14, 22, 20], [45, 37, 31], [90, 52, 42], [140, 66, 52], [185, 78, 62], [230, 90, 76], [280, 108, 96],
  [350, 122, 116], [430, 128, 124], [500, 125, 121], [555, 112, 106], [595, 88, 76], [622, 54, 42], [636, 18, 12], [640, 2, 2],
];
const RAT_KNOTS = RAT_KNOTS_1.map(([a, t, b]) => [a * RAT_K, t * RAT_K, b * RAT_K] as const);
export const RAT_LEN = 640 * RAT_K;
/** Where the tail grows from along the axis, and its length. */
export const TAIL_ROOT = 616 * RAT_K;
export const TAIL_LEN = 560 * RAT_K;

function knot(a: number, side: 1 | 2): number {
  if (a <= 0 || a >= RAT_LEN) return 0;
  for (let i = 1; i < RAT_KNOTS.length; i++) {
    const k1 = RAT_KNOTS[i]!;
    if (a > k1[0]) continue;
    const k0 = RAT_KNOTS[i - 1]!;
    const s = (a - k0[0]) / (k1[0] - k0[0]);
    return k0[side] + (k1[side] - k0[side]) * (1 - Math.cos(Math.PI * s)) * 0.5;
  }
  return 0;
}
export const ratTop = (a: number): number => knot(a, 1);
export const ratBottom = (a: number): number => knot(a, 2);

/** The rim where frame 1 finds the jaws: round its shoulders, the whole head inside. */
export const RIM_0 = 300;
/** The widest gape, mid-strike, before the jaws close on it. */
const FRAME_ONE_GAPE = 250;
/** The rim on the rat once it's whole inside: the lump lies just behind the hinges. */
export const RIM_FULL = RAT_LEN + JAW + 60;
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
const BITE: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 120 },
  { t: BITE_AT, at: 360, rate: 0 },
];
const HEAVE_STEPS = [140, 140, 160] as const;
/** The rim just before the gulp: after the heaves, the hind feet and a little of the tail. */
const PRE_GULP = 360 + 140 + 140 + 160 + 110 + 25;

/** Where the rim of the mouth is along the path (and along the rat, while it swallows). */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  HEAVES.forEach((h, i) => (r += HEAVE_STEPS[i]! * ramp(t, h, h + (i === 2 ? 0.34 : 0.25))));
  for (const h of HEAVES) r -= 10 * window01(t, h - 0.45, h + 0.1, 0.25);
  // Over the hind feet, then a little on along the tail as it's slurped.
  r += 110 * ramp(t, 3.95, KICK_AT + 0.05) + 25 * ramp(t, SLURP_FROM, GULP_AT - 0.05);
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

/** The body's half depths at rat place `a` for a meal scaled `size`. */
/** Rounded off at both ends in the gut, the rump as well as the head: an egg, not a box. */
const round = (a: number): number => (a <= 0 || a >= RAT_LEN ? 0 : Math.sin((Math.PI * a) / RAT_LEN) ** 0.45);
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(ratTop(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(ratBottom(a)));

/** The meal's size inside: whole until it digests away. */
export const lumpSize = (t: number): number => {
  if (t >= 9.5) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.14 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  // From nothing on frame 1 (as at the loop's end), so the seam matches.
  return pop * ramp(t, 0, 0.4) * (1 - ramp(t, 7.3, 9.5));
};

/** The jaws held round the trailing hind feet (below the axis) as they go in, then round the tail. */
const feetGape = (rim: number, t: number): number => (t < GULP_AT ? window01(rim, 560 * RAT_K, 760 * RAT_K, 50) : 0);
const tailGape = (t: number): number => (t > 4.1 && t < GULP_AT - 0.02 ? 18 + 5 * Math.sin(t * 40) : 0);

export function jawLen(t: number): number {
  const u = seam(t);
  return JAW + (JAW_STRIKE - JAW) * window01(u, -0.6, 0, 0.25);
}

export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  // Through the strike the lips close onto the next rat as they reach it: its outline at the rim, one period on.
  const rim = seam(t) < 0 && t > 8 ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? headU(t) : RAT_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const feet = feetGape(rim, t);
  const tail = tailGape(t);
  const tipTop = Math.max(free, 40 * feet, tail, swallowing ? withSkin(ratTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, 120 * feet, tail, swallowing ? withSkin(ratBottom(rim - walk)) : 0);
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
 * The hood side on, 1 its resting flare. Reared (the game's hood ability)
 * it spreads into a broad shield about 2.5 times the neck; it narrows to
 * frame 1's flare as it strikes, folds flat while it swallows, then back.
 */
export const HOOD_SPREAD = 2;
export const HOOD_REAR = 3.8;
export function hoodAt(t: number): number {
  const u = seam(t);
  const extra = u < 0
    ? (HOOD_REAR - 1) * ramp(t, REAR_AT + 0.1, REAR_AT + 0.5) + (HOOD_SPREAD - HOOD_REAR) * ramp(t, 11.3, STRIKE_AT)
    : (HOOD_SPREAD - 1) * (1 - ramp(u, 0.55, 1.15));
  const flat = 0.4 * window01(t, 0.9, 6.3, 0.45);
  return 1 - flat + extra;
}

/** How far it has reared, 0 .. 1: up from the crawl's end, down into the strike. */
export const rearAt = (t: number): number => ramp(t, REAR_AT, REAR_AT + 0.35) * (1 - ramp(t, 11.25, STRIKE_AT));
/** World units the head is lifted at full rear, and how much of the body behind it comes up. */
export const LIFT = 190;
export const LIFT_REACH = 560;

/**
 * Side on for the swallow, the game's top-down head over the crawl, side on
 * again as it rears to spread its hood. Each switch is a cut on one frame,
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
