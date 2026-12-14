import { ramp, window01 } from '../short';
import { HEAD_ROOT, sacOffset } from './frogArt';
import { PERIOD } from './path';
import { BALL_A, BALL_RX, BALL_RY, BITE_AT, BODY_END, CROAK_IN_AT, croaking, GULP_AT, NEXT_FROG_AT, headU, jawWalk, LEG_REACH, lumpSize, mealRim, NECK_W, SAC_R, sacAt, seam } from './story';

/** The jaws as they sit on the bullfrog, and the lump it makes inside the snake (story.ts has the beats). */

/** The jaws' length: long and gaping for the strike, drawn in once they've bitten. */
const JAW = 420;
const JAW_SWALLOW = 350;
/** On the frog's head: the gape just the snout's length and a little more (the head drawn as deep as ever, jawDepth). */
const JAW_GRIP = 240;
/** The lips' place on the frog over which the grip lets go to the head's own length, as the body goes in. */
const JAW_GRIP_FROM = 200;
const JAW_GRIP_TO = 660;
const SKIN = 6;
/** How wide the jaws gape on frame 1, either side of its axis: wider than it needs, before they bite down. */
const FRAME_ONE_GAPE = 190;

/** The frog's head about its axis, nose (0) to the neck: how far above and below (frogArt.ts's outline, in world units). */
const HEAD_KNOTS: readonly (readonly [number, number, number])[] = [
  [0, 18, 16], [24, 46, 40], [70, 84, 66], [138, 118, 80], [160, 104, 86], [230, 98, 90],
];
const HEAD_END = 230;

function headHalf(a: number, side: 1 | 2): number {
  if (a <= 0 || a >= HEAD_END) return 0;
  for (let i = 1; i < HEAD_KNOTS.length; i++) {
    const k1 = HEAD_KNOTS[i]!;
    if (a > k1[0]) continue;
    const k0 = HEAD_KNOTS[i - 1]!;
    const s = (a - k0[0]) / (k1[0] - k0[0]);
    return k0[side] + (k1[side] - k0[side]) * (1 - Math.cos(Math.PI * s)) * 0.5;
  }
  return 0;
}

/** The body's half depth `a` along: a long oval. */
export const bodyHalf = (a: number): number => {
  const u = (a - BALL_A) / BALL_RX;
  return BALL_RY * Math.sqrt(Math.max(0, 1 - u * u));
};

/** Where a vocal sac's middle sits (along the axis, below it) and its radius, at fullness `sac`: it swells back and down from the mouth's corner. */
export function sacPlace(sac: number): { a: number; y: number; r: number } {
  const r = SAC_R * Math.max(0, sac);
  const o = sacOffset(r);
  // The head sits 6 above the axis (frogDraw.ts).
  return { a: HEAD_ROOT - o.x, y: o.y - 6, r };
}

/** How far below the axis the sac reaches at `a`. */
const sacHalf = (a: number, sac: number): number => {
  if (sac <= 0.05) return 0;
  const c = sacPlace(sac);
  const dx = a - c.a;
  return Math.abs(dx) >= c.r ? 0 : c.y + Math.sqrt(c.r * c.r - dx * dx);
};
/** How much a blown sac at the lips pushes the lower jaw down: the soft skin squeezes out past the jaw's tip, so only part of it. */
const SAC_PUSH = 0.5;
/** The lower jaw's reach under the frog at `a`: its chin, or part way down a sac at the lips. */
const jawBottom = (a: number, sac: number): number => {
  const chin = Math.max(headHalf(a, 2), bodyHalf(a));
  return Math.max(chin, chin + SAC_PUSH * (sacHalf(a, sac) - chin));
};

export const frogTop = (a: number): number => Math.max(headHalf(a, 1), bodyHalf(a));
export const frogBottom = (a: number, sac: number): number => Math.max(headHalf(a, 2), bodyHalf(a), sacHalf(a, sac));

const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const withSkin = (v: number): number => v + (v > 0 ? SKIN : 0);

/** The skin tents from the body's shoulder down to the neck behind it while the jaws still hold the frog: a straight fall. */
const tentHalf = (a: number): number => {
  const from = BALL_A - 0.55 * BALL_RX;
  return a >= from ? 0 : Math.max(0, 0.84 * BALL_RY - 0.6 * (from - a));
};

/** The lips come off the frog's rump over its thighs: a straight fall behind it. */
const rumpHalf = (a: number): number => {
  const from = BALL_A + 0.75 * BALL_RX;
  return a <= from ? 0 : Math.max(0, 0.66 * BALL_RY - 0.9 * (a - from));
};

/** How much of the head's bump and the tent is left on the lump: gone soon after the gulp, so the lump is a smooth oval. */
const bumpAt = (t: number): number => 1 - ramp(t, GULP_AT - 0.1, GULP_AT + 0.25);

/** The body's half widths at frog place `a` (the lump scaled about its own middle by its size); a croak inside swells the throat. */
function swell(a: number, t: number, side: 1 | 2): number {
  const size = lumpSize(t);
  if (size <= 0.02) return NECK_W / 2;
  const at = BALL_A + (a - BALL_A) / size;
  const head = Math.max(headHalf(at, side), tentHalf(at)) * bumpAt(t);
  const sac = t < GULP_AT && side === 2 ? sacHalf(at, sacAt(t)) * (0.7 + 0.3 * croaking(t)) : 0;
  return smoothMax(NECK_W / 2, size * withSkin(Math.max(head, bodyHalf(at), sac)));
}
export const swellTop = (a: number, t: number): number => swell(a, t, 1);
export const swellBottom = (a: number, t: number): number => swell(a, t, 2);

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp, the lips parting at the muffled croak. */
export function freeGape(t: number): number {
  const u = seam(t);
  // The strike: open wide, then clamped on the snout as it reaches it, well before frame 1.
  if (u >= -0.6 && u < 0.8) return FRAME_ONE_GAPE * Math.min(ramp(u, -0.55, -0.34), 1 - ramp(u, -0.34, -0.14)) + 22 * window01(u, 0.55, BITE_AT + 0.05, 0.1);
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 26 * Math.sin((Math.PI * (t - c)) / 0.2));
  return Math.max(open, 12 * window01(t, CROAK_IN_AT, CROAK_IN_AT + 0.45, 0.1));
}

export interface JawFrame {
  /** Half openings at the tips and at the hinges, above and below the axis. */
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  /** How far behind the rim the hinges are, along the axis. */
  readonly reach: number;
  /** Clamped on the frog's head (1): the lips meet at the hinges and the head fills the gape, nothing of the mouth showing. */
  readonly clamp: number;
}

/** How much of the inside of the mouth shows: only when it gapes on nothing (the strike, the chews, the muffled croak). */
export const insideShown = (t: number): number => Math.min(1, freeGape(t) / 40);

/** The lips' place on the frog in the mouth: this one's, or over the strike the next one's (far off once it's swallowed). */
const rimOnFrog = (t: number): number => (t > NEXT_FROG_AT ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? headU(t) : 4000);

/** Gripping the frog's head, 1, while the lips are on it (eased off as its body goes in); eased in as the next strike begins. */
const headGrip = (t: number): number => (t > NEXT_FROG_AT ? ramp(seam(t), -1.3, -0.8) : 1 - ramp(rimOnFrog(t), JAW_GRIP_FROM, JAW_GRIP_TO));

/**
 * The jaws' length, hinge to tip: long and gaping through the strike; short on the frog's head, so the gape is only
 * as long as the snout that fills it (behind it, just the dark throat); then the head's own length for the swallow.
 */
export function jawLen(t: number): number {
  const u = seam(t);
  const rest = JAW_SWALLOW + (JAW_GRIP - JAW_SWALLOW) * headGrip(t);
  return rest + (JAW - rest) * (u < 0 ? Math.min(ramp(u, -1.2, -0.5), 1 - ramp(u, -0.75, -0.05)) : 0);
}

/** The jaws' depth, as the length they'd have drawn true: never less than the head's own, so a short grip doesn't shrink the head. */
export const jawDepth = (t: number): number => Math.max(jawLen(t), JAW_SWALLOW);

/** Where the toes end behind, along the axis, stretched out. */
export const FEET_END = BODY_END - 40 + LEG_REACH;
/** The jaws still round the long legs while only they are left, as they go in. */
const legGape = (rim: number, t: number): number => (t < GULP_AT + 0.2 ? window01(rim, BODY_END - 40, FEET_END, 60) : 0);

/** The jaws as they sit on the meal at time t. */
export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  // Over the strike the jaws close on the next frog, which stands where frame 1's does.
  const rim = t > NEXT_FROG_AT ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? headU(t) : 4000;
  const walk = jawWalk(t);
  const sac = t < GULP_AT || t > NEXT_FROG_AT ? sacAt(t) : 0;
  const free = freeGape(t);
  const legs = legGape(rim, t);
  const top = swallowing ? withSkin(Math.max(frogTop(rim + walk), rumpHalf(rim + walk))) : 0;
  const bottom = swallowing ? withSkin(Math.max(jawBottom(rim - walk, sac), rumpHalf(rim - walk))) : 0;
  const tipTop = Math.max(free, 40 * legs, top);
  const tipBottom = Math.max(free * 1.05, 70 * legs, bottom);
  const len = jawLen(t);
  let reach = len;
  let hingeTop = NECK_W / 2;
  let hingeBottom = NECK_W / 2;
  for (let i = 0; i < 3; i++) {
    const a = mealRim(t) - reach;
    hingeTop = swellTop(a, t);
    hingeBottom = swellBottom(a, t);
    const rise = Math.max(tipTop - hingeTop, tipBottom - hingeBottom, Math.min(120, hingeTop - tipTop, hingeBottom - tipBottom));
    reach = Math.sqrt(Math.max(len * len * 0.3, len * len - rise * rise));
  }
  const inMouth = t < GULP_AT + 0.4 || t > NEXT_FROG_AT;
  const clamp = inMouth ? (1 - insideShown(t)) * (1 - ramp(rim, HEAD_END, HEAD_END + 120)) : 0;
  return { tipTop, tipBottom, hingeTop, hingeBottom, reach, clamp };
}
