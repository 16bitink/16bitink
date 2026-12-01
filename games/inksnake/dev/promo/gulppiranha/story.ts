import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../short';
import { DRIFT, pathAt, PERIOD, TILT } from '../gulphen/path';
import { BITE_AT, GULP_AT, HEAVES, jawLen, jawWalk, LOOP_S, lumpSize, NECK_W, seam, SLURP_AT } from '../gulpcapy/story';
import { PEDUNCLE_A, PIRANHA_LEN, piranhaBottom, piranhaTop, skinBottom, skinTop } from './shape';

/**
 * "How did that fit a whole piranha": the turtle short's flooded water, its
 * green anaconda, its camera and its beats (../gulpturtle/story.ts), and a
 * meal with teeth. It goes in tail first, so its face is out to the last:
 *
 *   0     frame 1: the jaws gaping round its tail fin in the shallows, a splash, its "!", its mouth shut
 *   0.75  the bite lands on the tail stock; it thrashes
 *   1.9   heave, 2.8 heave: up its deep body, over the dorsal fin
 *   3.65  heave: up to its gill cover; only its head is left
 *   3.9   the lower jaw reaches on under its chin; it twists, snout down, jaws open
 *   4.12  CHOMP on the snake's lower lip: the snake winces; no blood, no wound
 *   4.35  it lets go; 4.55 the last slurp
 *   4.9   GULP: the jaws snap shut, a deep-bodied lump, "+10"
 *   5.05  "how did THAT fit"; 5.6 "Bigger!"; 6.05 the tongue flicks
 *   6.4   the camera pulls back; the snake swims on, digesting
 *   8.0   the next piranha swims up under the water, facing the snake
 *   10.3  it turns away, its red belly flashing; 11.0 it rises to the surface
 *   11.35 "!"; 11.55 the strike, which is frame 1.
 */
export { BITE_AT, GULP_AT, HEAVES, LOOP_S, lumpSize, NECK_W, seam, SLURP_AT };
export { BODY_LEN, jawLen, jawWalk, SPURT, tongue, wrap } from '../gulpcapy/story';
export type EyeState = 'open' | 'squeeze' | 'happy';

/** The chomp: the lower jaw reaches under its chin, the piranha twists down and bites, holds, lets go. */
export const REACH_AT = 3.82;
export const TWIST_AT = 3.9;
export const CHOMP_AT = 4.12;
export const LET_GO_AT = 4.32;
export const NEXT_FISH_AT = 8;
export const TURN_AT = 10.3;
export const RISE_AT = 10.95;
export const SPOT_AT = 11.35;
export const STRIKE_AT = 11.55;

const SKIN = 8;
/** The rim where frame 1 finds the jaws: round its tail stock, the tail fin in the mouth. */
export const RIM_0 = 150;
const FRAME_ONE_GAPE = 300;
export const RIM_FULL = 1080;
const WAIT_RIM = -190;
/** Where the lips hold while it bites, how far the lower jaw reaches past them, and how far its snout twists down. */
export const CHOMP_RIM = 560;
export const LEAD = 132;
export const BEND = 0.1;

// ---------------------------------------------------------------- the head along the path

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 160 },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: RIM_FULL, rate: 0 },
  { t: 7.4, at: RIM_FULL + 220 },
  { t: 10.1, at: PERIOD + WAIT_RIM - 110 },
  { t: 11, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
/** Up the body heave by heave, a little slip back before each, held while it bites, then the slurp and the gulp. */
const SWALLOW: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 160 },
  { t: BITE_AT, at: 250, rate: 0 },
  { t: HEAVES[0] - 0.12, at: 244, rate: 0 },
  { t: HEAVES[0] + 0.3, at: 380, rate: 0 },
  { t: HEAVES[1] - 0.1, at: 374, rate: 0 },
  { t: HEAVES[1] + 0.3, at: 500, rate: 0 },
  { t: HEAVES[2] - 0.1, at: 494, rate: 0 },
  { t: HEAVES[2] + 0.32, at: CHOMP_RIM, rate: 0 },
  { t: SLURP_AT, at: CHOMP_RIM + 6, rate: 0 },
  { t: GULP_AT - 0.06, at: 740, rate: 600 },
  { t: GULP_AT + 0.1, at: RIM_FULL, rate: 0 },
];

/** Where the rim of the mouth is along the path, u: on the fish (u = its `a`) while swallowing, then swimming on to the next one. */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  return t >= 6.5 ? curveAt(CRAWL, t).at : curveAt(SWALLOW, t).at;
}

/** The rim on the meal, for reading the lump: stays put once the meal is whole inside. */
export const mealRim = (t: number): number => Math.min(RIM_FULL, t < NEXT_FISH_AT ? headU(t) : RIM_FULL);

/** The lower jaw reaching on under its chin, 0 .. 1, and the start it gives when bitten (world units down). */
export const reachAt = (t: number): number => Math.min(ramp(t, REACH_AT, TWIST_AT + 0.12), 1 - ramp(t, LET_GO_AT, LET_GO_AT + 0.22));
export const flinchAt = (t: number): number => (t > CHOMP_AT && t < CHOMP_AT + 0.45 ? 26 * Math.exp(-7 * (t - CHOMP_AT)) * Math.min(1, (t - CHOMP_AT) / 0.04) : 0);

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  if (u >= -0.5 && u < 0.7) return FRAME_ONE_GAPE * Math.min(ramp(u, -0.5, -0.02), 1 - ramp(u, 0.2, BITE_AT));
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 26 * Math.sin((Math.PI * (t - c)) / 0.2));
  return open;
}

export interface JawFrame {
  /** Half openings at the tips and at the hinges, above and below the axis. */
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  /** How far behind the rim the hinges are, along the axis. */
  readonly reach: number;
  /** How far the lower jaw's tip reaches past the rim (world units). */
  readonly lead: number;
}

const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const withSkin = (v: number): number => v + (v > 0 ? SKIN : 0);

/**
 * Once it's down, the lump settles into a round, deep bulge: LUMP_DEEP times
 * the neck's width, short tapers both ends, centred on its deep body.
 */
export const LUMP_DEEP = 1.75;
const LUMP_MID = 330;
const LUMP_HALF = 230;
export const roundLump = (a: number): number => {
  const x = Math.abs(a - LUMP_MID) / LUMP_HALF;
  return x >= 1 ? 0 : ((LUMP_DEEP * NECK_W) / 2 - SKIN) * Math.sqrt(1 - x ** 3);
};
/** How far the lump has settled from the fish's own outline into the round bulge, 0 .. 1. */
export const roundAt = (t: number): number => (t < NEXT_FISH_AT ? ramp(t, GULP_AT - 0.14, GULP_AT) : 1);

/** The body's half widths at fish place `a` for a meal scaled `size`, settled `round` into the bulge. */
export const swellTop = (a: number, size: number, round = 0): number => smoothMax(NECK_W / 2, size * withSkin(lerp(skinTop(a), roundLump(a), round)));
export const swellBottom = (a: number, size: number, round = 0): number => smoothMax(NECK_W / 2, size * withSkin(lerp(skinBottom(a), roundLump(a), round)));

/** The jaws as they sit on the meal at time t. */
export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  const rim = seam(t) < 0 && t > 8 ? 0 : t < GULP_AT + 0.4 ? headU(t) : PIRANHA_LEN + 900;
  const reachOn = reachAt(t);
  const walk = jawWalk(t) * (1 - reachOn);
  const lead = LEAD * reachOn;
  const free = freeGape(t);
  const tipTop = Math.max(free, swallowing ? withSkin(piranhaTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, swallowing ? withSkin(piranhaBottom(rim - walk + lead)) : 0) + flinchAt(t);
  const len = jawLen(t);
  let reach = len;
  let hingeTop = NECK_W / 2;
  let hingeBottom = NECK_W / 2;
  const size = lumpSize(t);
  for (let i = 0; i < 3; i++) {
    const a = mealRim(t) - reach;
    hingeTop = swellTop(a, size, roundAt(t));
    hingeBottom = swellBottom(a, size, roundAt(t));
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeBottom));
    reach = Math.sqrt(Math.max(len * len * 0.3, len * len - rise * rise));
  }
  return { tipTop, tipBottom, hingeTop, hingeBottom, reach, lead };
}

/** How much of the head is the side view (1) rather than the game's top-down sprite (0). */
export const sideView = (t: number): number => Math.max(1 - ramp(t, 6.45, 6.85), ramp(t, 10.8, 11.25));

/** The snake's eye: screwed up at each heave, wincing at the bite, pleased after the gulp. */
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h) => t > h - 0.05 && t < h + 0.4)) return 'squeeze';
  if (t > CHOMP_AT && t < LET_GO_AT + 0.15) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  return t >= GULP_AT + 0.3 && t < 6.2 ? 'happy' : 'open';
}

// ---------------------------------------------------------------- the piranha

export interface FishPose {
  /** Its tail fin's trailing edge in the world, and its axis's tilt (tail end up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  /** 1 facing left (away from the snake) .. −1 facing right: its width on screen as it turns. */
  readonly facing: number;
  /** Its teeth locked on the snake's lip. */
  readonly biting: boolean;
  /** Mouth 0 shut .. 1 wide; the tail fin's sweep −1 .. 1; how far it is folded in the mouth 0 .. 1; the pectoral fin's swing. */
  readonly mouth: number;
  readonly sweep: number;
  readonly fold: number;
  readonly pec: number;
  /** How far under the water it is 0 .. 1, its red belly catching the light 0 .. 1, and its "!" look. */
  readonly under: number;
  readonly flash: number;
  readonly alarm: boolean;
  /** How far it's held up out of the water (world units), for its ripples. */
  readonly lifted: number;
}

/** The body twisting in the jaws: small fast flexes, building after the bite, none at the seam. */
const thrash = (t: number): number => 0.05 * Math.sin(2 * Math.PI * 2.3 * t) * ramp(t, 0.35, 1.0) * (1 - ramp(t, HEAVES[2], TWIST_AT));

/** The twist down to bite: down, a jab at the snap, held, back. */
export const twistAt = (t: number): number =>
  Math.min(ramp(t, TWIST_AT, CHOMP_AT - 0.02), 1 - ramp(t, LET_GO_AT, LET_GO_AT + 0.2)) + 0.08 * window01(t, CHOMP_AT - 0.03, CHOMP_AT + 0.1, 0.04);

/** Its jaws drawn over the snake's lower lip, 0 .. 1: from when they open round it until it lets go. */
export const jawsOverAt = (t: number): number => Math.min(ramp(t, TWIST_AT - 0.04, TWIST_AT + 0.08), 1 - ramp(t, LET_GO_AT + 0.04, LET_GO_AT + 0.16));

/** Its jaws gaping as it twists down, and snapping shut on the lip. */
export const mouthAt = (t: number): number => Math.min(ramp(t, TWIST_AT + 0.02, CHOMP_AT - 0.05), 1 - ramp(t, CHOMP_AT - 0.04, CHOMP_AT));

/** Turns the pose `tilt` about its place `pivot` along it, keeping that point where it was. */
function turnedAbout(x: number, y: number, tilt: number, pivot: number, extra: number): { x: number; y: number; tilt: number } {
  const [r0, r1] = [-tilt, -(tilt + extra)];
  const p = { x: x - pivot * Math.cos(r0), y: y - pivot * Math.sin(r0) };
  return { x: p.x + pivot * Math.cos(r1), y: p.y + pivot * Math.sin(r1), tilt: tilt + extra };
}

function swallowedFish(t: number): FishPose {
  const rim = headU(t);
  const turned = turnedAbout(0, 0, TILT, Math.min(rim, CHOMP_RIM), thrash(t) + BEND * twistAt(t));
  return {
    ...turned,
    facing: 1,
    mouth: mouthAt(t),
    biting: t >= CHOMP_AT - 0.01 && t < LET_GO_AT + 0.06,
    sweep: 0,
    fold: ramp(rim, 160, 280),
    pec: 0.5 * Math.sin(2 * Math.PI * 3.1 * t) * ramp(t, 0.2, 0.6),
    under: 0,
    flash: 0,
    alarm: true,
    lifted: 40 * ramp(t, 0.5, 1.1),
  };
}

const SWIM: readonly Key[] = [
  { t: NEXT_FISH_AT, at: -1000, rate: 320 },
  { t: 9.6, at: -260 },
  { t: TURN_AT, at: -60, rate: 0 },
  { t: RISE_AT, at: -60, rate: 0 },
];

function nextFish(t: number): FishPose {
  const swam = curveAt(SWIM, t);
  const to = 1 - ramp(t, RISE_AT, 11.45);
  const pace = clamp01(swam.rate / 200);
  const turn = ramp(t, TURN_AT, TURN_AT + 0.4);
  const settle = ramp(t, SPOT_AT, STRIKE_AT);
  return {
    x: DRIFT.x + swam.at * to,
    y: DRIFT.y + 70 * to,
    tilt: lerp(0.02 * Math.sin(2 * Math.PI * 1.3 * t), TILT, ramp(t, RISE_AT, SPOT_AT)),
    facing: Math.cos(Math.PI * (1 - turn)),
    mouth: 0,
    biting: false,
    sweep: lerp(Math.sin(2 * Math.PI * 3 * t) * (0.35 + 0.65 * pace), 0, settle),
    fold: 0,
    pec: lerp(0.35 * Math.sin(2 * Math.PI * 2.2 * t), 0, settle),
    under: 1 - ramp(t, RISE_AT, RISE_AT + 0.35),
    flash: Math.sin(Math.PI * clamp01((t - TURN_AT + 0.05) / 0.6)),
    alarm: t >= SPOT_AT - 0.1,
    lifted: 0,
  };
}

/** The piranha in play at time t, if any. */
export function fishAt(t: number): FishPose | null {
  if (t < GULP_AT - 0.02) return swallowedFish(t);
  return t >= NEXT_FISH_AT ? nextFish(t) : null;
}

/** Only its head still out (for the tests): the body in, the face not. */
export const onlyHeadLeft = (t: number): boolean => headU(t) >= CHOMP_RIM - 10 && t < GULP_AT;

/** Its place `a`, `h` (fish units) in the world for a pose, facing left. */
export function placeOn(c: FishPose): (a: number, h: number) => { x: number; y: number } {
  const rot = -c.tilt;
  const [cos, sin] = [Math.cos(rot), Math.sin(rot)];
  return (a, h) => ({ x: c.x - a * cos + h * sin, y: c.y - a * sin - h * cos });
}

/** Used by the test: where the head would be next on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
export { PEDUNCLE_A, PIRANHA_LEN };
