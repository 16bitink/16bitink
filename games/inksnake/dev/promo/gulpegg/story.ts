import { curveAt, type Key, lerp, ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';

/**
 * "How did that fit a whole egg": chapter 4's savanna, the African
 * egg-eater (Dasypeltis, an eggs-only diet and a gape of 3.4 body widths in
 * logic/species.ts) and a guineafowl egg from the long grass (a guinea-egg,
 * logic/chapters/savanna.ts: "you stop to swallow one, then spit out the
 * shell"). The capybara and turtle shorts' beats, camera and path, then the
 * game's own twist:
 *
 *   0     frame 1: the jaws stretched round the egg's front half, mid-gulp
 *   0.75  the bite settles; 1.9, 2.8, 3.65 heaves: the jaws walk on over the
 *         widest part, the scales part over pale skin, the neck goes egg-shaped
 *   4.25  only the blunt end is left; 4.55 the last slurp
 *   4.9   GULP: the jaws snap shut, an egg-shaped lump in the neck, "+36"
 *   5.05  "how did THAT fit"; 5.6 "Bigger!"
 *   6.15  CRACK: the spines in its neck crack the shell; the lump crumples
 *   6.3   the contents slide on down the body as a soft swelling
 *   6.55  the folded shell comes back up the neck; 6.95 it is spat out, neat
 *   7.1   "…and returned the packaging"; 7.45 the tongue flicks
 *   7.55  cut to the game's top-down head; 7.6 it crawls on past the shell
 *   9.6   the next egg in the grass; 9.6–11.0 Dewy's badge, "what should it swallow next?"
 *   10.95 cut back to the side-on head, waiting; 11.55 the strike, which is frame 1.
 *
 * World units are screen px at zoom 1 (camera.ts); the path is the hen
 * short's (gulphen/path.ts): the egg's pointed end at u = 0, the rest of it
 * along u > 0, the snake coming from u < 0.
 */
export const LOOP_S = 12;

export const BITE_AT = 0.75;
export const HEAVES = [1.9, 2.8, 3.65] as const;
export const END_AT = 4.25;
export const SLURP_AT = 4.55;
export const GULP_AT = 4.9;
export const SPURT = 5.6;
export const CRACK_AT = 6.15;
export const SHELL_UP_AT = 6.55;
export const SPIT_AT = 6.95;
export const TOP_VIEW_AT = 7.55;
export const SIDE_VIEW_AT = 10.95;
export const STRIKE_AT = 11.55;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

/** The egg-eater's slim body (its head hardly wider), its length, and its jaws' length striking and swallowing. */
export const NECK_W = 120;
export const BODY_LEN = 2600;
export const JAW = 280;
const JAW_SWALLOW = 220;
const SKIN = 6;

/**
 * The guineafowl egg's outline, as the game's (chapters/savannaCrittersEggs.ts):
 * an ellipse broadened at the blunt end and drawn out a little at the
 * pointed one. Its art origin is EGG_CX along it from the pointed end.
 */
export const EGG = { rx: 262, ry: 196, swell: 0.2, point: 0.1 } as const;
export const EGG_LEN = EGG.rx * (2 + EGG.point);
export const EGG_CX = EGG.rx * (1 + EGG.point);

/** The outline's point at angle th about the art origin, pointed end at +x. */
export function eggOutline(th: number): { x: number; y: number } {
  const c = Math.cos(th);
  return { x: EGG.rx * c * (1 + EGG.point * Math.max(0, c) ** 2), y: EGG.ry * Math.sin(th) * (1 - EGG.swell * c) };
}

const EGG_TABLE = Array.from({ length: 401 }, (_, i) => {
  const p = eggOutline((i / 400) * Math.PI);
  return { a: EGG_CX - p.x, h: p.y };
});

/** Half the egg's height at `a` from its pointed end (0 outside it). */
export function eggHalf(a: number): number {
  if (a <= 0 || a >= EGG_LEN) return 0;
  let lo = 0;
  let hi = EGG_TABLE.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (EGG_TABLE[m]!.a < a) lo = m;
    else hi = m;
  }
  const [p, q] = [EGG_TABLE[lo]!, EGG_TABLE[hi]!];
  return p.h + ((q.h - p.h) * (a - p.a)) / Math.max(1e-6, q.a - p.a);
}

/** Where along it the egg is widest. */
export const EGG_WIDEST = EGG_TABLE.reduce((m, p) => (p.h > m.h ? p : m)).a;

// ---------------------------------------------------------------- the head along the path

/** The rim where frame 1 finds the jaws: over the egg's pointed half, just short of its widest. */
export const RIM_0 = 290;
/** How wide the jaws gape on frame 1, either side of the axis: just round the egg. */
const FRAME_ONE_GAPE = EGG.ry + SKIN + 6;
/** The lips closed in front of the egg, which lies in the neck behind the head. */
export const RIM_FULL = EGG_LEN + 300;
const WAIT_RIM = -70;
export const CRAWL_AT = 7.6;

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 150 },
];
const CRAWL: readonly Key[] = [
  { t: CRAWL_AT, at: RIM_FULL, rate: 0 },
  { t: 8.3, at: RIM_FULL + 300 },
  { t: 10.2, at: PERIOD + WAIT_RIM - 120 },
  { t: 10.9, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
/** Over the egg: each heave walks the jaws on, after a little slip back. */
const SWALLOW: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 150 },
  { t: BITE_AT, at: 312, rate: 0 },
  { t: HEAVES[0] - 0.1, at: 304, rate: 0 },
  { t: HEAVES[0] + 0.3, at: 362, rate: 0 },
  { t: HEAVES[1] - 0.1, at: 354, rate: 0 },
  { t: HEAVES[1] + 0.32, at: 420, rate: 0 },
  { t: HEAVES[2] - 0.1, at: 412, rate: 0 },
  { t: HEAVES[2] + 0.36, at: 476, rate: 0 },
  { t: END_AT, at: 486, rate: 0 },
  { t: SLURP_AT, at: 512, rate: 60 },
  { t: GULP_AT - 0.05, at: 540, rate: 400 },
  { t: GULP_AT + 0.12, at: RIM_FULL, rate: 0 },
];

/** Where the rim of the mouth is along the path, u. */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  return t >= CRAWL_AT ? curveAt(CRAWL, t).at : curveAt(SWALLOW, Math.min(t, GULP_AT + 0.12)).at;
}

/** The rim on the egg in play: this one, or the next one's (a period on) through the strike. */
export const localRim = (t: number): number => headU(t) - (t >= STRIKE_AT ? PERIOD : 0);

/** The rim on the meal, for reading the lump: put once the egg is whole inside, then drawn back as the shell comes up the neck. */
export function mealRim(t: number): number {
  if (t >= STRIKE_AT || t < GULP_AT) return Math.min(RIM_FULL, localRim(t));
  return RIM_FULL - (RIM_FULL - EGG_LEN + 40) * ramp(t, SHELL_UP_AT, SPIT_AT);
}

/** The jaws walking: each side's rim leads in turn (world units, upper + / lower −). */
export const jawWalk = (t: number): number => 12 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, 0.9, GULP_AT - 0.3, 0.3);

const bell = (t: number, from: number, to: number): number => (t <= from || t >= to ? 0 : Math.sin(((t - from) / (to - from)) * Math.PI));

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp, the shell spat out. */
export function freeGape(t: number): number {
  const u = seam(t);
  if (u >= -0.5 && u < BITE_AT) return FRAME_ONE_GAPE * Math.min(ramp(u, -0.5, -0.05), 1 - ramp(u, 0.25, BITE_AT));
  const chews = Math.max(bell(t, GULP_AT + 0.4, GULP_AT + 0.6), bell(t, GULP_AT + 0.8, GULP_AT + 1)) * 24;
  return Math.max(chews, 74 * bell(t, SPIT_AT - 0.18, SPIT_AT + 0.3));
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

/** What is in the neck: the egg's scale (1 whole .. 0 gone) and how far it is crushed (0 whole .. 1 a folded shell). */
export interface Lump {
  readonly size: number;
  readonly crush: number;
}

export function lumpAt(t: number): Lump {
  if (t >= STRIKE_AT || t < GULP_AT) return { size: 1, crush: 0 };
  const s = t - GULP_AT;
  const pop = 1 + 0.12 * Math.exp(-6 * s) * Math.sin(16 * s);
  const c = t - CRACK_AT;
  const jolt = c > 0 && c < 0.5 ? 0.1 * Math.exp(-7 * c) * Math.sin(30 * c) : 0;
  return { size: (pop + jolt) * (1 - ramp(t, SPIT_AT - 0.02, SPIT_AT + 0.06)), crush: ramp(t, CRACK_AT, CRACK_AT + 0.22) };
}

/** The meal's half height at `a`: the egg, or once crushed a short low fold of shell about its middle. */
function mealHalf(a: number, lump: Lump): number {
  const mid = EGG_WIDEST;
  const len = lerp(1, 0.55, lump.crush);
  return eggHalf(mid + (a - mid) / len) * lerp(1, 0.52, lump.crush) * lump.size;
}

/** The body's half widths over the meal at `a` (top and underside alike: an egg is round). */
export const swell = (a: number, lump: Lump): number => smoothMax(NECK_W / 2, withSkin(mealHalf(a, lump)));

/** The contents, poured on down the body after the crack: a soft swelling `d` behind the tip (world units added to the half width). */
export function contentsAt(t: number, d: number): number {
  const k = window01(t, CRACK_AT + 0.12, 9.6, 0.5);
  if (k <= 0) return 0;
  const at = lerp(RIM_FULL - EGG_WIDEST, 1500, ramp(t, CRACK_AT + 0.1, 8.6));
  const u = (d - at) / 190;
  return Math.abs(u) >= 1 ? 0 : 34 * k * (1 - u * u) ** 2;
}

/** The jaws' length: long and gaping as they lunge, drawn in to the head's own length as they close round the egg, so frame 1's hinges sit wide on it. */
export function jawLen(t: number): number {
  const u = seam(t);
  return JAW_SWALLOW + (JAW - JAW_SWALLOW) * (u < 0 ? ramp(u, -1.2, -0.6) * (1 - ramp(u, -0.3, -0.02)) : 0);
}

/** The jaws as they sit on the meal at time t. */
export function jawsAt(t: number): JawFrame {
  const onEgg = t < GULP_AT + 0.4 || t >= STRIKE_AT;
  const rim = onEgg ? localRim(t) : -1;
  const walk = jawWalk(t);
  const free = freeGape(t);
  // The snap shut over the blunt end takes a few frames, not one: the egg's steep end is let go of gently.
  const shut = t < STRIKE_AT ? 1 - ramp(t, GULP_AT - 0.1, GULP_AT + 0.1) : 1;
  const onTip = (a: number): number => (onEgg ? withSkin(eggHalf(t < STRIKE_AT && t > GULP_AT - 0.1 ? Math.min(a, 520) : a)) * shut : 0);
  const tipTop = Math.max(free, onTip(rim + walk));
  const tipBottom = Math.max(free * 1.05, onTip(rim - walk));
  const len = jawLen(t);
  const lump = lumpAt(t);
  let reach = len;
  let hingeTop = NECK_W / 2;
  for (let i = 0; i < 3; i++) {
    hingeTop = swell(mealRim(t) - reach, lump);
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeTop));
    reach = Math.sqrt(Math.max(len * len * 0.3, len * len - rise * rise));
  }
  return { tipTop, tipBottom, hingeTop, hingeBottom: hingeTop, reach };
}

/** The side-on head (1) or the game's top-down one (0): a clean cut each way, never a crossfade. */
export const sideView = (t: number): number => (t >= TOP_VIEW_AT && t < SIDE_VIEW_AT ? 0 : 1);

export type EyeState = 'open' | 'squeeze' | 'happy';
export function snakeEye(t: number): EyeState {
  if (HEAVES.some((h) => t > h - 0.05 && t < h + 0.4)) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  if (t > CRACK_AT - 0.04 && t < CRACK_AT + 0.3) return 'squeeze';
  if (t > SPIT_AT - 0.2 && t < SPIT_AT + 0.15) return 'squeeze';
  return (t >= GULP_AT + 0.3 && t < CRACK_AT - 0.04) || (t >= SPIT_AT + 0.15 && t < TOP_VIEW_AT) ? 'happy' : 'open';
}

/** The tongue, 0 in .. 1 out. */
export function tongue(t: number): number {
  for (const s of [7.3, 7.56, 10.45, 10.7]) if (t >= s && t < s + 0.22) return Math.sin(((t - s) / 0.22) * Math.PI);
  return 0;
}

// ---------------------------------------------------------------- the eggs and the shell

/** The next egg lies a period on, there as soon as this one is gone (off screen until the camera turns to it). */
export const NEXT_EGG_AT = GULP_AT + 0.1;

/** The egg in play at time t, as the offset its world place has (the next one sits a period on), or null when none is out. */
export function eggAt(t: number): { readonly u0: number } | null {
  if (t < NEXT_EGG_AT) return { u0: 0 };
  return t >= NEXT_EGG_AT ? { u0: PERIOD } : null;
}

export interface ShellPose {
  /** World place of its middle, its turn, and how squashed it is on landing (1 none). */
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly squash: number;
}

const FLY_S = 0.42;
/** Where it lands: ahead of the snout and a little nearer the camera. */
const REST_U = RIM_FULL + 170;
const REST_DOWN = 150;

/** The spat shell: out of the mouth in an arc, a bounce, then lying there, left behind off screen by the loop's end; null before the spit. */
export function shellAt(t: number): ShellPose | null {
  if (t < SPIT_AT) return null;
  const mouth = pathAt(RIM_FULL - 10);
  const rest = pathAt(REST_U);
  const end = { x: rest.x, y: rest.y + REST_DOWN };
  const k = Math.min(1, (t - SPIT_AT) / FLY_S);
  const land = t - SPIT_AT - FLY_S;
  const bounce = land > 0 && land < 0.3 ? 22 * Math.sin((land / 0.3) * Math.PI) * (1 - land / 0.3) : 0;
  return {
    x: lerp(mouth.x, end.x, k),
    y: lerp(mouth.y, end.y, k * k) - 150 * Math.sin(Math.PI * k) - bounce,
    rot: -0.5 * Math.sin(Math.PI * k) + 0.9 * (1 - k) * k,
    squash: land > 0 && land < 0.16 ? 1 - 0.18 * Math.sin((land / 0.16) * Math.PI) : 1,
  };
}

/** Used by the test: where the head is. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
