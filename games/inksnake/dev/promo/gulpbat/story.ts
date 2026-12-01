import { curveAt, type Key, ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';
import { BAT_K, BAT_LEN, batBottom, batTop, RUMP_A } from './batShape';

/**
 * "How did that fit a whole bat", chapter 5's rainforest floor: the paradise
 * flying snake and a fruit bat (the bat is the flying snake's own catch in
 * the game: logic/chapters/rainforestPrey.ts, caught as it swoops low), the
 * gulprat short's beats. The joke is the wings: spread, it's ten times as
 * wide as the snake. It goes down head first, the wings folding back along
 * its sides at each heave, and a wingtip goes in last:
 *
 *   0     frame 1: the jaws round its head and shoulders, the wings spread wide and flapping
 *   0.75  the bite lands; the wings beat on, frantic
 *   1.9   heave: the wings fold half back; 2.8 heave: folded along its sides; 3.65 heave: in to the rump
 *   4.25  only the folded wingtips are left; they flick
 *   4.3   slurped in like spaghetti, the upper wingtip, then the lower one last (4.55 the slurp)
 *   4.9   GULP: the jaws snap shut, a bat-shaped lump, "+16"
 *   5.05  "how did THAT fit"
 *   5.6   "Bigger!"; 6.05 the tongue flicks
 *   6.4   the camera pulls back; the snake crawls on, digesting
 *   8.0   the next bat flies in low over the forest floor; 8.1 "it had WINGS though"
 *   9.45  the side view comes back (a cut, as at 6.65); 9.6 the snake rears, head and neck up off the ground
 *   10.0  the bat flutters on the spot, low after insects; 10.05 "!"
 *   9.6–11.0 the comment badge: Dewy, "what should it swallow next?"
 *   11.25 the snake drops out of the rear into the strike
 *   11.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1 over the camera's zoom; the path is
 * the hen short's (gulphen/path.ts), the bat's nose at u = MEAL_U, its body along u > MEAL_U:
 * far enough along the row that the snake's own coils lie well clear of its wings.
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

/** The flying snake is slender: its neck, its long head's jaws, its length. */
export const NECK_W = 80;
export const BODY_LEN = 3400;
export const JAW = 200;
const JAW_STRIKE = 260;
const SKIN = 8;

export { BAT_LEN, batBottom, batTop };

/** The rim where frame 1 finds the jaws: round its shoulders, the whole head inside. */
export const RIM_0 = 8.6 * BAT_K;
const FRAME_ONE_GAPE = 190;
/** The rim on the bat once it's whole inside: the lump lies just behind the hinges. */
export const RIM_FULL = BAT_LEN + JAW + 60;
const WAIT_RIM = -190;

// ---------------------------------------------------------------- the head along the path

/** Where the bat's nose lies along the path's row (which runs straight from u = −120 to 1180). */
export const MEAL_U = 560;

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + MEAL_U + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + MEAL_U + RIM_0, rate: 120 },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: MEAL_U + RIM_FULL, rate: 0 },
  { t: 7.4, at: MEAL_U + RIM_FULL + 260 },
  { t: 9.45, at: PERIOD + MEAL_U + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + MEAL_U + WAIT_RIM, rate: 0 },
];
const BITE_RIM = 9.6 * BAT_K;
const BITE: readonly Key[] = [
  { t: 0, at: MEAL_U + RIM_0, rate: 120 },
  { t: BITE_AT, at: MEAL_U + BITE_RIM, rate: 0 },
];
/** Each heave hauls it in past the shoulders, the chest, the hips. */
const HEAVE_STEPS = [3.2 * BAT_K, 3.0 * BAT_K, 2.7 * BAT_K] as const;
const KICK_STEP = 0.8 * BAT_K;
const SLURP_STEP = 1.2 * BAT_K;
const PRE_GULP = BITE_RIM + HEAVE_STEPS.reduce((s, v) => s + v, 0) + KICK_STEP + SLURP_STEP;
/** The lunge over it at the gulp, spread over a third of a second so the head never jumps. */
const GULP_LUNGE: readonly [number, number] = [GULP_AT - 0.05, GULP_AT + 0.3];

/** Where the rim of the mouth is along the path (and along the bat, while it swallows). */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  HEAVES.forEach((h, i) => (r += HEAVE_STEPS[i]! * ramp(t, h, h + (i === 2 ? 0.34 : 0.25))));
  for (const h of HEAVES) r -= 8 * window01(t, h - 0.45, h + 0.1, 0.25);
  r += KICK_STEP * ramp(t, 3.95, KICK_AT + 0.05) + SLURP_STEP * ramp(t, SLURP_FROM, GULP_AT - 0.05);
  return r + (RIM_FULL - PRE_GULP) * ramp(t, GULP_LUNGE[0], GULP_LUNGE[1]);
}

/** The lips along the bat (world units from its nose), while it's being swallowed. */
export const rimOnMeal = (t: number): number => headU(t) - MEAL_U;

/** The rim on the meal, for reading the lump: stays put once it's whole inside. */
export const mealRim = (t: number): number => Math.min(RIM_FULL, t < NEXT_AT ? rimOnMeal(t) : RIM_FULL);

// ---------------------------------------------------------------- the wings

/** How far the wings are folded, 0 spread .. 1 along its sides: half at the first heave, most at the second, all at the third. */
export function foldAt(t: number): number {
  if (t >= NEXT_AT || t < 0) return 0;
  return 0.5 * ramp(t, HEAVES[0] - 0.08, HEAVES[0] + 0.3) + 0.32 * ramp(t, HEAVES[1] - 0.08, HEAVES[1] + 0.3) + 0.18 * ramp(t, HEAVES[2] - 0.08, HEAVES[2] + 0.3);
}

/** Wingbeats a second: a whole number of beats a loop (54), so the beat matches over the seam. */
export const FLAP_HZ = 4.5;
/** Where a wing is in its beat, 0 the downstroke .. 1 the top of the upstroke: frame 1 is a downstroke, the wings spread their widest. */
export const flapUp = (t: number): number => 0.5 - 0.5 * Math.cos(2 * Math.PI * FLAP_HZ * wrap(t));

/** Which wing goes in last: the lower one (side +1), its hand caught outside the lips and fanned out behind the rump. */
export const LAST_WING = 1;
export const TRAIL = { [-1]: 0, [1]: 0 } as const;
/** How far a wing's hand is fanned out behind the rump: the last wing's, from the third heave until it's slurped. */
export const fanAt = (t: number, side: -1 | 1): number => (side === LAST_WING && t < NEXT_AT ? ramp(t, HEAVES[2] - 0.1, HEAVES[2] + 0.35) * (1 - ramp(t, SLURP_FROM + 0.2, GULP_AT - 0.1)) : 0);
/** When each wing's tip is slurped: the upper one first, the lower one last. */
const SLURPS = { [-1]: [SLURP_FROM, SLURP_AT + 0.12], [1]: [SLURP_FROM + 0.14, GULP_AT - 0.06] } as const;

/** World units a wing has been pulled in at the lips, past where the jaws have walked: faster and faster, as spaghetti. */
export function wingIn(t: number, side: -1 | 1): number {
  if (t < SLURP_FROM || t >= GULP_AT) return t >= GULP_AT && t < NEXT_AT ? Infinity : 0;
  const [from, to] = SLURPS[side];
  const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
  const tip = (side === LAST_WING ? 28.4 : 23.4) * BAT_K;
  // Far enough by the end that the tip is past the lips where they are then.
  return (tip - rimOnMeal(to) + 30) * s ** 2.2;
}

/** Only the wingtips still out (for the test). */
export const onlyWingtipsLeft = (t: number): boolean => rimOnMeal(t) > RUMP_A && t < GULP_AT && t > KICK_AT;

export function jawWalk(t: number): number {
  return 14 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, 0.9, 3.95, 0.3);
}

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  if (u >= -0.5 && u < 0) return FRAME_ONE_GAPE * window01(u, -0.5, 0, 0.22);
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 20 * Math.sin((Math.PI * (t - c)) / 0.2));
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

/** Squeezed in the gut the lump is a little slimmer than the bat, and behind the hinges it's packed shorter. */
const LUMP = 0.78;
const COMPRESS = 0.66;
/** The bat's place `a` lying `d` behind the lips, with the lips at `rim` along it. */
export const lumpPlace = (rim: number, d: number): number => rim - (d <= JAW ? d : JAW + (d - JAW) / COMPRESS);

/** Rounded off at both ends in the gut: an egg, not a box; the folded wingtips packed in with it. */
const LUMP_LEN = RUMP_A + 2 * BAT_K;
const round = (a: number): number => (a <= 0 || a >= LUMP_LEN ? 0 : Math.sin((Math.PI * a) / LUMP_LEN) ** 0.45);
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(batTop(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * round(a) * withSkin(batBottom(a)));

/** The meal's size inside: whole until it digests away. */
export const lumpSize = (t: number): number => {
  if (t >= 9.5) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.14 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  return pop * ramp(t, 0, 0.4) * (1 - ramp(t, 7.3, 9.5));
};

/** Round the trailing wingtips the lips hold a narrow gap, trembling as they're slurped. */
const tipGape = (t: number): number => (t > KICK_AT - 0.15 && t < GULP_AT - 0.02 ? 24 + 5 * Math.sin(t * 40) : 0);

export function jawLen(t: number): number {
  const u = seam(t);
  return JAW + (JAW_STRIKE - JAW) * window01(u, -0.6, 0, 0.25);
}

export function jawsAt(t: number): JawFrame {
  // The lips hold the bat's outline while any of it is still out; at the gulp they snap shut.
  const swallowing = t < GULP_AT - 0.02 || (seam(t) < 0 && seam(t) > -1);
  const rim = seam(t) < 0 && t > 8 ? rimOnMeal(t) - PERIOD : t < GULP_AT + 0.4 ? rimOnMeal(t) : BAT_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const tips = tipGape(t);
  const tipTop = Math.max(free, tips, swallowing ? withSkin(batTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, tips, swallowing ? withSkin(batBottom(rim - walk)) : 0);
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

/** How far it has reared, 0 .. 1: up from the crawl's end (a flying snake strikes from a raised S), down into the strike. */
export const rearAt = (t: number): number => ramp(t, REAR_AT, REAR_AT + 0.35) * (1 - ramp(t, 11.25, STRIKE_AT));
/** World units the head is lifted at full rear, and how much of the body behind it comes up. */
export const LIFT = 150;
export const LIFT_REACH = 520;

/**
 * Side on for the swallow, the game's top-down head over the crawl, side on
 * again as it rears. Each switch is a cut on one frame, never a crossfade.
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
