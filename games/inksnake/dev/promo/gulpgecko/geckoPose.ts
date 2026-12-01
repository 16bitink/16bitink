import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import { pathAt, PERIOD } from './path';
import { type AH, LEG, type LegName, LEGS } from './shape';
import { drag, FREE_AT, GRIP_AT, GULP_AT, HEAVES, KICK_AT, LOOK_UP_AT, LOOP_S, NEXT_AT, POPS, rimOn, seam, SLURP_AT, SPOT_AT, STRIKE_AT } from './story';

/** The tokay's poses: where it is, each foot and toe, its tail and its head (story.ts has the beats). */

export interface FootPose {
  /** Where the foot is, in the gecko's own frame (a back from the snout, h up). */
  readonly at: AH;
  /** Each toe, 0 stuck flat to the bark .. 1 peeled right off and curled up. */
  readonly toes: readonly number[];
  /** 0 on the bark .. 1 lifted (a step, or tucked against the body). */
  readonly lift: number;
  /** How hard the toes are splayed: 1 at rest, more when it clamps on. */
  readonly splay: number;
}

export interface GeckoPose {
  /** Path u of its snout: the gecko lies along the branch from there. */
  readonly u: number;
  readonly alarm: boolean;
  readonly feet: Readonly<Record<LegName, FootPose>>;
  /** Near legs show only behind this place along it (they go into the mouth past it). */
  readonly legClip: number;
  /** The tail's curl up (radians at its tip) and its head's lift (radians, nose up). */
  readonly tail: number;
  readonly head: number;
}

/** Where a foot goes once it's free: folded back along the flank (the forelegs) or the tail (the hind legs). */
const FOLDED: Readonly<Record<LegName, AH>> = {
  foreNear: { a: 292, h: -52 },
  foreFar: { a: 272, h: -40 },
  hindNear: { a: 512, h: -34 },
  hindFar: { a: 492, h: -24 },
};

/** A toe's peel: snaps up with a little overshoot. */
function peel(t: number, at: number): number {
  const s = t - at;
  if (s <= 0) return 0;
  if (s >= 0.12) return 1;
  const k = s / 0.12;
  return Math.min(1.12, 1.3 * Math.sin(k * Math.PI * 0.62));
}

function swallowedFoot(name: LegName, t: number): FootPose {
  const leg = LEG[name];
  const d = drag(t);
  const free = ramp(t, FREE_AT[name], FREE_AT[name] + 0.16);
  // Held fast on the bark: the body slides on past it.
  const stuck = { a: leg.foot.a + d, h: leg.foot.h };
  const at = { a: lerp(stuck.a, FOLDED[name].a, free), h: lerp(stuck.h, FOLDED[name].h, free) };
  // Clamped on (as frame 1 finds it), and the grip tightens as it's pulled: the toes spread.
  const splay = GRIP_SPLAY + 0.12 * ramp(t, 0.7, 1.3) * (1 - free);
  return { at, toes: POPS[name].map((p) => Math.max(peel(t, p), free)), lift: free, splay };
}
/** How hard a clamped-on tokay splays its toes. */
const GRIP_SPLAY = 1.18;

// ---------------------------------------------------------------- the next one, walking down the branch

/** Its snout's place along the path, from far up the branch to where frame 1 finds it. */
const WALK: readonly Key[] = [
  { t: NEXT_AT, at: PERIOD + 1200, rate: -320 },
  { t: 9.5, at: PERIOD + 180 },
  { t: GRIP_AT, at: PERIOD, rate: 0 },
  { t: LOOP_S, at: PERIOD, rate: 0 },
];
const STRIDE = 130;
/** Each foot's step in the gait cycle: diagonal pairs together. */
const PHASE: Readonly<Record<LegName, number>> = { foreNear: 0, hindFar: 0.04, foreFar: 0.5, hindNear: 0.54 };
const STANCE = 0.62;

function walkingFoot(name: LegName, t: number, walked: number, settle: number): FootPose {
  const leg = LEG[name];
  const p = (((walked / STRIDE + PHASE[name]) % 1) + 1) % 1;
  // In stance the foot holds the bark while the body goes over it; in swing it reaches forward again.
  const half = (STRIDE * STANCE) / 2;
  const off = p < STANCE ? -half + STRIDE * p : half - 2 * half * ((p - STANCE) / (1 - STANCE));
  const lift = p < STANCE ? 0 : Math.sin(((p - STANCE) / (1 - STANCE)) * Math.PI);
  const k = 1 - settle;
  const grip = ramp(t, GRIP_AT - 0.05, GRIP_AT + 0.25);
  return {
    at: { a: leg.foot.a + off * k, h: leg.foot.h + 22 * lift * k },
    toes: [0, 0, 0, 0, 0].map(() => 0.85 * lift * k),
    lift: lift * k,
    splay: 1 + (GRIP_SPLAY - 1) * grip,
  };
}

function nextGecko(t: number): GeckoPose {
  const w = curveAt(WALK, t);
  const walked = PERIOD + 1200 - w.at;
  const settle = ramp(t, GRIP_AT - 0.35, GRIP_AT + 0.05);
  const feet = Object.fromEntries(LEGS.map((n) => [n, walkingFoot(n, t, walked, settle)])) as Record<LegName, FootPose>;
  const pace = clamp01(-w.rate / 300);
  return {
    u: w.at,
    alarm: t >= SPOT_AT - 0.1,
    feet,
    legClip: -Infinity,
    tail: 0.08 * pace * Math.sin((2 * Math.PI * walked) / STRIDE) + 0.05,
    head: 0.04 * pace + 0.1 * ramp(t, LOOK_UP_AT, LOOK_UP_AT + 0.3) * (1 - ramp(t, SPOT_AT, STRIKE_AT + 0.2)) + FRAME_ONE_HEAD * ramp(t, SPOT_AT, STRIKE_AT),
  };
}
/** On frame 1 its head is lifted a touch in alarm. */
const FRAME_ONE_HEAD = 0.05;

function swallowedGecko(t: number): GeckoPose {
  const feet = Object.fromEntries(LEGS.map((n) => [n, swallowedFoot(n, t)])) as Record<LegName, FootPose>;
  // The tail curls up once as the jaws reach it, then is slurped in straight.
  const curl = t > KICK_AT && t < SLURP_AT + 0.1 ? Math.sin(((t - KICK_AT) / (SLURP_AT + 0.1 - KICK_AT)) * Math.PI) : 0;
  return {
    u: -drag(t),
    alarm: true,
    feet,
    // Before its forefeet let go they stand out in front of the jaws; then they fold back in.
    legClip: rimOn(t) - 500 * (1 - ramp(t, HEAVES[0], HEAVES[0] + 0.12)),
    tail: 0.05 + 1.5 * curl + 0.06 * Math.sin(2 * Math.PI * 3 * t) * ramp(t, 0.8, 1.2) * (1 - ramp(t, 3.2, 3.6)),
    head: FRAME_ONE_HEAD * (1 - ramp(t, 0.3, 1.2)),
  };
}

/** The tokay in play at time t, if any. */
export function geckoAt(t: number): GeckoPose | null {
  if (seam(t) >= -0.6 && seam(t) < 0) return nextGecko(t);
  if (t < GULP_AT - 0.02) return swallowedGecko(t);
  return t >= NEXT_AT ? nextGecko(t) : null;
}

/** Its snout in the world. */
export const snoutAt = (g: GeckoPose): ReturnType<typeof pathAt> => pathAt(g.u);

/** How many toes are still stuck on the bark at t (for the tests). */
export function toesStuck(t: number): number {
  const g = geckoAt(t);
  if (!g) return 0;
  return LEGS.reduce((n, l) => n + g.feet[l].toes.filter((v) => v < 0.5).length, 0);
}
