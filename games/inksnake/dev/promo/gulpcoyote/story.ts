import { curveAt, type Key, ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';

/**
 * "How did that fit a whole coyote", a dry wash on the desert's edge at dusk
 * (a fence line, the houses' lights beyond): a rock python (the game's
 * jungle rival, chapters/jungleRivalsPython.ts) and a coyote (the dunes
 * chapter's hunter, chapters/dunesCrittersCoyote.ts), on gulpkrat's rig,
 * slowed down: the coyote is long, so the gulp comes in four clear heaves,
 * and after it the coyote-shaped bulge travels down the body. The coyote
 * goes calmly, head first, its forelegs folding back, its bushy tail last:
 *
 *   0     frame 1: the jaws round its muzzle, its eye and ears just outside, "fits or not?"
 *   0.75  the bite lands
 *   2.0   heave (the neck), 3.45 heave (the shoulders: the forelegs fold back),
 *   4.9   heave (the chest), 6.35 heave (the hips): the jaws unhinge wider at each
 *   7.3   only the hind legs and the tail are left; the hind legs go in
 *   7.45  the bushy tail is slurped in, its black tip last (7.8 the slurp)
 *   8.3   GULP: the jaws snap shut, a coyote-shaped lump
 *   8.45  "how did THAT fit"; 9.0 "Bigger!"
 *   9.9   the camera pulls back; the python crawls on, the bulge travelling down its body
 *   11.4  the fact line
 *   14.6  the next coyote trots in
 *   18.45 the side view comes back (a cut, as at 10.05); 18.6 the python lifts its head to strike
 *   19.0  the coyote stops; 19.05 "!"
 *   20.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1 over the camera's zoom; the path is
 * the hen short's (gulphen/path.ts), the coyote's nose at u = 0, its body along u > 0.
 */
export const LOOP_S = 21;

export const BITE_AT = 0.75;
export const HEAVES = [2.0, 3.45, 4.9, 6.35] as const;
/** How long each heave's haul takes: the last, over the haunches, a little longer. */
export const HEAVE_LEN = [0.45, 0.5, 0.5, 0.6] as const;
export const KICK_AT = 7.3;
export const SLURP_FROM = 7.45;
export const SLURP_AT = 7.8;
export const GULP_AT = 8.3;
export const SPURT = 9.0;
export const CRAWL_FROM = 9.9;
export const NEXT_AT = 14.6;
export const REAR_AT = 18.6;
export const FREEZE_AT = 19.0;
export const SPOT_AT = 19.05;
export const STRIKE_AT = 20.55;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

/** The python's neck and its jaws' length. */
export const NECK_W = 112;
export const BODY_LEN = 3600;
export const JAW = 250;
/** The jaws gape longer for the strike, drawn in to the head's own length once they've bitten. */
const JAW_STRIKE = 320;
const SKIN = 8;

/** The coyote is drawn this much bigger than the sizes below (world units at 1). */
export const COY_K = 1.2;

/**
 * The coyote side on, about its axis, nose (0) to rump: how far above and
 * below it. A long narrow muzzle, the stop rising to a flat crown, a slim
 * neck, then the deep narrow chest, the waist tucked up, the haunches and a
 * round rump: a lean wild dog, far deeper than the python's neck.
 */
const COY_KNOTS_1: readonly (readonly [number, number, number])[] = [
  [0, 9, 9], [20, 22, 20], [70, 32, 27], [125, 42, 33], [162, 60, 40], [200, 78, 52], [240, 86, 64], [282, 84, 72],
  [330, 78, 76], [395, 104, 104], [455, 122, 136], [515, 118, 140], [580, 106, 112], [645, 100, 64], [700, 106, 76],
  [752, 112, 94], [795, 96, 84], [824, 56, 48], [842, 2, 2],
];
const COY_KNOTS = COY_KNOTS_1.map(([a, t, b]) => [a * COY_K, t * COY_K, b * COY_K] as const);
export const COY_LEN = 842 * COY_K;
/** Where the tail grows from along the axis, and its length. */
export const TAIL_ROOT = 812 * COY_K;
export const TAIL_LEN = 360 * COY_K;
/** The shoulders and the hips along the axis: past them the forelegs fold back, the hind legs trail. */
export const SHOULDER_A = 450 * COY_K;
export const HIP_A = 735 * COY_K;

function knot(a: number, side: 1 | 2): number {
  if (a <= 0 || a >= COY_LEN) return 0;
  for (let i = 1; i < COY_KNOTS.length; i++) {
    const k1 = COY_KNOTS[i]!;
    if (a > k1[0]) continue;
    const k0 = COY_KNOTS[i - 1]!;
    const s = (a - k0[0]) / (k1[0] - k0[0]);
    return k0[side] + (k1[side] - k0[side]) * (1 - Math.cos(Math.PI * s)) * 0.5;
  }
  return 0;
}
export const coyTop = (a: number): number => knot(a, 1);
export const coyBottom = (a: number): number => knot(a, 2);

/** The rim where frame 1 finds the jaws: round its muzzle, its eye and ears outside. */
export const RIM_0 = 140 * COY_K;
/** The widest gape, mid-strike, before the jaws close on it. */
const FRAME_ONE_GAPE = 120 * COY_K;
/** The rim on the coyote once it's whole inside: the lump lies just behind the hinges. */
export const RIM_FULL = COY_LEN + JAW + 60;
/** After the gulp the lump travels this far down the body (world units along it). */
export const SINK = 1150;
const WAIT_RIM = -190;

// ---------------------------------------------------------------- the head along the path

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 120 },
];
/** Fat with its meal it crawls slowly, then waits, coiled, for the next one. */
const CRAWL: readonly Key[] = [
  { t: CRAWL_FROM, at: RIM_FULL, rate: 0 },
  { t: 11, at: RIM_FULL + 170 },
  { t: 17.6, at: PERIOD + WAIT_RIM - 60 },
  { t: 18.45, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
const BITE_RIM = 215 * COY_K;
const BITE: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 120 },
  { t: BITE_AT, at: BITE_RIM, rate: 0 },
];
/** Each heave hauls it in: over the neck, the shoulders, the chest, the haunches. */
const HEAVE_STEPS = [130 * COY_K, 145 * COY_K, 150 * COY_K, 140 * COY_K] as const;
/** Over the hind legs as they trail, then on along the tail as it's slurped. */
const FEET_STEP = 70 * COY_K;
const TAIL_STEP = 25;
const PRE_GULP = BITE_RIM + HEAVE_STEPS.reduce((s, v) => s + v, 0) + FEET_STEP + TAIL_STEP;

/** Where the rim of the mouth is along the path (and along the coyote, while it swallows). */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= CRAWL_FROM) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  HEAVES.forEach((h, i) => (r += HEAVE_STEPS[i]! * ramp(t, h, h + HEAVE_LEN[i]!)));
  // Slipping back a little as it settles its grip before each heave.
  for (const h of HEAVES) r -= 12 * window01(t, h - 0.5, h + 0.05, 0.22);
  r += FEET_STEP * ramp(t, KICK_AT - 0.35, KICK_AT + 0.1) + TAIL_STEP * ramp(t, SLURP_FROM, GULP_AT - 0.05);
  return r + (RIM_FULL - PRE_GULP) * ramp(t, GULP_AT - 0.05, GULP_AT + 0.1);
}

/** The rim on the meal, for reading the lump: once it's whole inside, the lump slides on down the body. */
export function mealRim(t: number): number {
  if (t < GULP_AT) return Math.min(RIM_FULL, headU(t));
  return RIM_FULL + SINK * ramp(t, GULP_AT + 0.9, 16.8);
}

/** How much of the tail is in the mouth: what the rim has passed, then the slurp, faster and faster. */
export function tailIn(t: number): number {
  if (t >= GULP_AT || t < 0) return t >= GULP_AT && t < NEXT_AT ? TAIL_LEN : 0;
  const passed = Math.max(0, headU(t) - TAIL_ROOT);
  const s = Math.min(1, Math.max(0, (t - SLURP_FROM) / (GULP_AT - 0.06 - SLURP_FROM)));
  return Math.min(TAIL_LEN, passed + (TAIL_LEN - passed) * s ** 2.2);
}

/** The jaws walking: each side's rim leads in turn (world units, upper + / lower −). */
export function jawWalk(t: number): number {
  return 14 * Math.sin(2 * Math.PI * 0.8 * t) * window01(t, 0.9, KICK_AT - 0.3, 0.3);
}

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  // Wide through the strike, closing on the coyote's head by frame 1: there the lips already grip it.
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

/** Squeezed in the gut the lump is shallower than the coyote standing, and behind the hinges it's packed shorter. */
const LUMP = 0.84;
const COMPRESS = 0.8;
/** The coyote's place `a` lying `d` behind the lips, with the lips at `rim` along it. */
export const lumpPlace = (rim: number, d: number): number => rim - (d <= JAW ? d : JAW + (d - JAW) / COMPRESS);

/** Rounded off at both ends in the gut, the rump as well as the head: an egg, not a box. */
const round = (a: number): number => (a <= 0 || a >= COY_LEN ? 0 : Math.sin((Math.PI * a) / COY_LEN) ** 0.32);
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(coyTop(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(coyBottom(a)));

/** The meal's size inside: whole as it travels down, then it digests away before the next one. */
export const lumpSize = (t: number): number => {
  if (t >= 18) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.14 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  // From nothing on frame 1 (as at the loop's end), so the seam matches.
  return pop * ramp(t, 0, 0.4) * (1 - ramp(t, 16.2, 18));
};

/** The jaws hold open round the trailing hind legs (below the axis), then round the tail. */
const feetGape = (rim: number, t: number): number => (t < GULP_AT ? window01(rim, HIP_A + 20 * COY_K, HIP_A + 160 * COY_K, 40) : 0);
const tailGape = (t: number): number => (t > KICK_AT - 0.1 && t < GULP_AT - 0.02 ? 22 + 5 * Math.sin(t * 40) : 0);

export function jawLen(t: number): number {
  const u = seam(t);
  return JAW + (JAW_STRIKE - JAW) * window01(u, -0.6, 0, 0.25);
}

export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  // Through the strike the lips close onto the next coyote as they reach it: its outline at the rim, one period on.
  const rim = seam(t) < 0 && t > LOOP_S / 2 ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? headU(t) : COY_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const feet = feetGape(rim, t);
  const tail = tailGape(t);
  const tipTop = Math.max(free, 40 * feet, tail, swallowing ? withSkin(coyTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, 110 * feet, tail, swallowing ? withSkin(coyBottom(rim - walk)) : 0);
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
export const rearAt = (t: number): number => ramp(t, REAR_AT, REAR_AT + 0.35) * (1 - ramp(t, 20.25, STRIKE_AT));
/** World units the head is lifted at full rear, and how much of the body behind it comes up. */
export const LIFT = 150;
export const LIFT_REACH = 560;

/**
 * Side on for the swallow, the game's top-down head over the crawl, side on
 * again as it lifts its head to strike. Each switch is a cut on one frame,
 * never a crossfade.
 */
export const TOP_VIEW_AT = 10.05;
export const SIDE_VIEW_AT = 18.45;
export const sideView = (t: number): number => (t >= TOP_VIEW_AT && t < SIDE_VIEW_AT ? 0 : 1);

export type EyeState = 'open' | 'squeeze' | 'happy';
/** Squeezed shut with the effort of each heave and through the slurp, pleased after. */
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h, i) => t > h - 0.05 && t < h + HEAVE_LEN[i]! + 0.15)) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  return t >= GULP_AT + 0.3 && t < 9.7 ? 'happy' : 'open';
}

export function tongue(t: number): number {
  for (const s of [9.45, 9.72, 13.2, 16.4, 18.2, 18.5]) if (t >= s && t < s + 0.24) return Math.sin(((t - s) / 0.24) * Math.PI);
  return 0;
}

/** Used by the test: where the head is on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
