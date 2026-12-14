import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../short';
import { DRIFT, pathAt, PERIOD, TILT } from './path';

/**
 * "How did that fit a giant bullfrog": chapter 9's jungle floor, played as a
 * highlight from a low three-quarter angle, the toad short's beats (gulptoad/)
 * with the jungle's king cobra and a breeding-yellow Indian bullfrog that
 * won't stop croaking, its two blue vocal sacs ballooning out at the corners
 * of its shut mouth:
 *
 *   0     frame 1: the jaws clamped shut round the frog's snout, its eye just outside the lips, its throat at rest, its "!"
 *   0.75  the bite takes a better grip; stuck, arms paddling
 *   1.6   croak (the sacs balloon against the lower jaw), 1.9 heave; 2.5 croak, 2.8 heave; 3.35 croak, 3.65 the big heave: the whole body
 *   4.0   only the long hind legs are left, stretched out; they kick twice
 *   4.55  the legs slurped in like spaghetti
 *   4.9   GULP: the jaws snap shut, a long lump, "+12"
 *   5.05  "how did THAT fit"
 *   5.6   "Bigger!"; 6.1 the tongue flicks
 *   6.4   the camera pulls back; the snake crawls on; 6.75 a muffled "croak?" from inside, the lump hiccups
 *   8.0   the next bullfrog hops in ("he called for backup"); 10.2 it lands; 10.45, 10.85 it croaks
 *   11.35 "!"; 11.45 it croaks; 11.55 the strike, which is frame 1.
 *
 * World units are screen px at zoom 1 (path.ts). camera.ts has the view,
 * words.ts the text and sounds; jaws.ts the jaws on the meal.
 */
export const LOOP_S = 12;

export const BITE_AT = 0.75;
export const HEAVES = [1.9, 2.8, 3.65] as const;
export const KICKS = [4.05, 4.32] as const;
export const SLURP_AT = 4.55;
export const GULP_AT = 4.9;
export const SPURT = 5.6;
export const CROAK_IN_AT = 6.75;
export const NEXT_FROG_AT = 8;
export const LANDED_AT = 10.2;
export const SPOT_AT = 11.35;
export const STRIKE_AT = 11.55;

/** Every croak: the sacs start to blow up this long before the heave it pushes against. */
const CROAK_LEAD = 0.3;
/** When the next frog's sacs start to fill: two croaks after landing, then a short one as it spots the snake, let down before the seam. */
export const NEXT_CROAKS = [10.45, 10.85, SPOT_AT - 0.15] as const;
/** When the swallowed frog's sacs start to fill: the last croak before the seam (long let down by frame 1), then one before every heave. */
export const CROAKS = [NEXT_CROAKS[2] - LOOP_S, ...HEAVES.map((h) => h - CROAK_LEAD)] as const;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

/** The king cobra's body width and length. */
export const NECK_W = 140;
export const BODY_LEN = 2700;

/** The frog's body, side on: its middle along the axis from the nose, its half length and half depth. */
export const BALL_A = 400;
export const BALL_RX = 225;
export const BALL_RY = 132;
/** Where its rump ends behind, along the axis. */
export const BODY_END = BALL_A + BALL_RX;

/** A vocal sac at full stretch, world units of radius. */
export const SAC_R = 76;

/** One croak's sac: blown up fast, held, let down. */
const croakPulse = (s: number, hold = 0.4): number => {
  if (s <= 0 || s >= hold + 0.3) return 0;
  if (s < 0.2) return Math.sin((s / 0.2) * (Math.PI / 2));
  if (s < hold) return 1;
  const f = (s - hold) / 0.3;
  return 1 - f * f * (3 - 2 * f);
};

/** The croak as it spots the snake is short: the sacs are down again by the seam, so frame 1's frog is at rest. */
const SPOT_HOLD = 0.25;

/** How full its vocal sacs are, 0 (at rest) .. ~1.2. Each croak of the swallowed frog is a little louder than the last. */
export function sacAt(t: number): number {
  if (t >= NEXT_FROG_AT) return Math.max(0, ...NEXT_CROAKS.map((c, i) => (i === 2 ? 1 : 0.85) * croakPulse(t - c, i === 2 ? SPOT_HOLD : 0.4)));
  return Math.max(0, ...CROAKS.map((c, i) => [1, 1, 1.1, 1.2][i]! * croakPulse(t - c, i === 0 ? SPOT_HOLD : 0.4)));
}

/** A croak sounding, 0 .. 1, for the "croak!" text and the throat's swell. */
export const croaking = (t: number): number => Math.max(0, ...CROAKS.slice(1).map((c) => window01(t, c + 0.06, c + 0.7, 0.14)));

// ---------------------------------------------------------------- the head along the path

/** The rim where frame 1 finds the jaws: clamped over its snout to just in front of its eye. */
export const RIM_0 = 84;
export const RIM_FULL = 1270;
const WAIT_RIM = -200;
/** How fast the jaws slide onto the snout over the seam: slowly, so frame 1 holds the frog's face. */
const STRIKE_RATE = 40;

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: STRIKE_RATE },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: RIM_FULL, rate: 0 },
  { t: 7.4, at: RIM_FULL + 160 },
  { t: 10.1, at: PERIOD + WAIT_RIM - 230, rate: 420 },
  { t: 11, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
const BITE: readonly Key[] = [
  { t: 0, at: RIM_0, rate: STRIKE_RATE },
  { t: BITE_AT, at: 100, rate: 0 },
];
const HEAVE_STEPS = [60, 95, 392] as const;
/** The legs, slurped in: from the rump to past the toes. */
const SLURP = 370;
const SNAP = 150;
/** What's left of the way to RIM_FULL after the bite, heaves, slurp and snap: the head gliding on as the lump slides back. */
const GLIDE = RIM_FULL - BITE[1]!.at - HEAVE_STEPS.reduce((a, b) => a + b, 0) - SLURP - SNAP;

/** Where the rim of the mouth is along the path, u: on the frog (u = its `a`) while swallowing, then crawling on to the next one. */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  // The last heave, the whole body at once, takes a little longer.
  HEAVES.forEach((h, i) => (r += HEAVE_STEPS[i]! * ramp(t, h, h + (i === 2 ? 0.5 : 0.25))));
  // Pushed back a little by each croak.
  for (const h of HEAVES) r -= 6 * window01(t, h - 0.32, h + 0.05, 0.14);
  r += SLURP * ramp(t, SLURP_AT, GULP_AT - 0.05);
  r += SNAP * ramp(t, GULP_AT - 0.1, GULP_AT + 0.1);
  return r + GLIDE * ramp(t, GULP_AT + 0.04, GULP_AT + 0.6);
}

/** The rim on the meal, for reading the lump: stays put once the meal is whole inside. */
export const mealRim = (t: number): number => Math.min(RIM_FULL, t < NEXT_FROG_AT ? headU(t) : RIM_FULL);

/** The jaws walking: each side's rim leads in turn (world units, upper + / lower −). */
export function jawWalk(t: number): number {
  return 16 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, 0.9, GULP_AT - 0.2, 0.3);
}

/** The meal's size inside: whole, a hiccup at each muffled croak, then it digests away. */
export const lumpSize = (t: number): number => {
  if (t >= 9.6) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.1 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  const hic = [CROAK_IN_AT, CROAK_IN_AT + 0.24].reduce((sum, c) => sum + 0.09 * Math.sin(Math.PI * clamp01((t - c) / 0.2)), 0);
  return Math.max(0, (pop + hic) * (1 - ramp(t, 7.6, 9.6)));
};

/** How much of the head is the side view (1) rather than the game's top-down sprite (0). */
export const sideView = (t: number): number => Math.max(1 - ramp(t, 7.3, 7.6), ramp(t, 10.8, 11.2));

/** The hood: the neck spread a little, through the strike and the swallow. */
export const hoodAt = (t: number): number => Math.max(1 - ramp(t, GULP_AT - 0.1, GULP_AT + 0.4), ramp(t, 11.2, 11.6));

export type EyeState = 'open' | 'squeeze' | 'happy';
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h) => t > h - 0.05 && t < h + 0.4)) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  if (t > CROAK_IN_AT - 0.02 && t < CROAK_IN_AT + 0.5) return 'open';
  return t >= GULP_AT + 0.3 && t < CROAK_IN_AT + 1.2 ? 'happy' : 'open';
}

/** The tongue, 0 in .. 1 out. */
export function tongue(t: number): number {
  for (const s of [6.05, 6.32, 10.55, 10.85]) if (t >= s && t < s + 0.24) return Math.sin(((t - s) / 0.24) * Math.PI);
  return 0;
}

// ---------------------------------------------------------------- the frog

export interface FrogPose {
  /** Its nose in the world (where frame 1's nose is), and its axis's tilt (nose up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  /** How full its vocal sacs are. */
  readonly sac: number;
  /** Head about the neck: 0 along the axis, negative up. */
  readonly neck: number;
  readonly alarm: boolean;
  /** Each front leg's swing about its shoulder, 0 standing .. positive trailing back. */
  readonly armNear: number;
  readonly armFar: number;
  /** Each hind leg: 0 folded under it .. 1 stretched out behind. */
  readonly legNear: number;
  readonly legFar: number;
  /** The feet's kick, radians. */
  readonly kickNear: number;
  readonly kickFar: number;
  /** Where the hips are along the axis, at least (they slide back ahead of the lips). */
  readonly hipAt: number;
  readonly hipBack: number;
  /** A shudder in time with a heave, 0 .. 1. */
  readonly shudder: number;
  /** Ground shadow, 0 .. 1, and how high it is off the ground (world units). */
  readonly shadow: number;
  readonly air: number;
}

/** Frame 1's head: lifted a little, so the eye stands clear of the upper jaw. */
const FRAME_ONE_NECK = -0.06;

/** A pulse at each heave. */
export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.05) / 0.35))));

/** How far back its hips slide, stretched out behind; past that the lips take the legs in. */
const HIP_MAX = 610;
/** The long legs, hip to toe tip, stretched out (frogLimbs.ts). */
export const LEG_REACH = 500;
/** The jaws have shut over its toes. */
const GONE_AT = GULP_AT + 0.03;

/** A kick of both legs: out and back, radians at the ankle. */
const kickAt = (t: number): number => KICKS.reduce((s, k) => s + (t > k && t < k + 0.26 ? Math.sin(((t - k) / 0.26) * 2 * Math.PI) * 0.9 : 0), 0);

function swallowedFrog(t: number): FrogPose {
  const a = headU(t);
  const arms = ramp(a, 200, 360);
  const legs = ramp(a, 420, 600);
  const paddle = Math.sin(2 * Math.PI * 3.2 * t);
  const kick = kickAt(t);
  return {
    x: 0, y: 0, tilt: TILT, sac: sacAt(t), neck: FRAME_ONE_NECK * (1 - ramp(t, 0.3, 1.5)), alarm: true,
    armNear: 0.3 * paddle * (1 - arms) + 1.1 * arms, armFar: -0.3 * paddle * (1 - arms) + 1.1 * arms,
    legNear: legs + 0.1 * Math.max(0, paddle) * (1 - legs), legFar: legs + 0.1 * Math.max(0, -paddle) * (1 - legs),
    kickNear: kick + 0.14 * paddle * (1 - legs), kickFar: -0.8 * kick - 0.14 * paddle * (1 - legs),
    hipAt: Math.min(a - 50, HIP_MAX), hipBack: 40 * ramp(a, 300, 450),
    shudder: heaveAt(t), shadow: 1 - ramp(a, 520, 680), air: 0,
  };
}

/** Its hops in from the left: each from → to along the ground (from the spot where frame 1 finds it), and when. */
interface Hop { readonly from: number; readonly to: number; readonly at: number; readonly end: number; readonly high: number }
const HOPS: readonly Hop[] = [
  { from: -1600, to: -1080, at: 8.15, end: 8.65, high: 190 },
  { from: -1080, to: -540, at: 8.95, end: 9.45, high: 190 },
  { from: -540, to: 0, at: 9.7, end: LANDED_AT, high: 160 },
];
export const HOP_TIMES = HOPS.map((h) => ({ up: h.at, down: h.end }));

function nextFrog(t: number): FrogPose {
  const hop = HOPS.find((h) => t < h.end) ?? HOPS[HOPS.length - 1]!;
  const u = clamp01((t - hop.at) / (hop.end - hop.at));
  const air = 4 * hop.high * u * (1 - u);
  const x = lerp(hop.from, hop.to, u);
  const rear = ramp(t, SPOT_AT - 0.05, LOOP_S - 0.25);
  const reach = Math.sin(Math.PI * u);
  // A squash as it lands.
  const land = Math.max(0, ...HOPS.map((h) => Math.sin(Math.PI * clamp01((t - h.end) / 0.2))));
  return {
    x: DRIFT.x + x, y: DRIFT.y + 30 * (1 - rear) - air + 12 * land,
    tilt: TILT * rear + 0.3 * Math.cos(Math.PI * u) * (u > 0 && u < 1 ? reach : 0) + 0.05 * (1 - rear) * (1 - reach),
    sac: sacAt(t),
    neck: lerp(-0.02, FRAME_ONE_NECK, rear),
    alarm: t >= SPOT_AT - 0.1,
    armNear: -0.9 * reach * (u > 0.4 ? 1 : -0.4), armFar: -0.8 * reach * (u > 0.4 ? 1 : -0.4),
    // Mid-leap the long legs kick right out behind.
    legNear: reach ** 0.6 * 0.95, legFar: reach ** 0.6 * 0.9,
    kickNear: 0, kickFar: 0, hipAt: 0, hipBack: 0, shudder: 0, shadow: 1 - 0.35 * (air / 190), air: air - 12 * land,
  };
}

/** The frog in play at time t, if any. */
export function frogAt(t: number): FrogPose | null {
  if (t < GONE_AT) return swallowedFrog(t);
  return t >= NEXT_FROG_AT ? nextFrog(t) : null;
}

/** Only its long legs still sticking out (for the audio and the tests): the body in, the toes not. */
export const onlyLegsLeft = (t: number): boolean => headU(t) >= BODY_END - 20 && headU(t) < BODY_END - 20 + LEG_REACH && t < GULP_AT;

/** Used by the test: where the head would be next on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
