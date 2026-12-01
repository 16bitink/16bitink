import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import { DRIFT, pathAt, TILT } from '../gulphen/path';
import type { Pt } from '../sprites';
import { BITE_AT, FREEZE_AT, GULP_AT, headU, HEAVES, KICK_AT, LOOP_S, NEXT_AT, RAT_K, SLURP_FROM, SPOT_AT, TAIL_LEN, TAIL_ROOT, tailIn } from './story';

/**
 * The rat in play: where it is and how its legs and tail are held. Frozen by
 * the hood mid-step (one fore paw lifted, the hind feet apart, the tail
 * curled up), which is frame 1's pose; then, bitten, it paddles; its hind
 * feet trail back as the jaws pass its hips, kick once, and go in; last its
 * tail, slurped in from the lips like spaghetti.
 */
export interface RatPose {
  /** Its nose in the world, and its axis's tilt (nose up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly alarm: boolean;
  /** Each leg's swing about its shoulder or hip: 0 hanging, positive trailing back. */
  readonly foreNear: number;
  readonly foreFar: number;
  readonly hindNear: number;
  readonly hindFar: number;
  /** How far the hips have slid back along it as the feet trail (world units). */
  readonly hindBack: number;
  /** A ruffle at a heave, 0 .. 1; a bob while it runs (world units). */
  readonly shudder: number;
  readonly bob: number;
  readonly shadow: number;
  readonly tail: TailPose;
}

export interface TailPose {
  /** How curled up it is, 0 lying out .. 1 (frame 1). */
  readonly curl: number;
  /** A lash travelling down it, 0 .. 1, and its phase. */
  readonly lash: number;
  readonly phase: number;
  /** How much of it is in the snake's mouth (world units), and the rim's path place it goes in at. */
  readonly inside: number;
  readonly lipsU: number;
}

/** The leg swing that stands a leg plumb with the body tilted up by TILT. */
const PLUMB = TILT;
/** Frozen mid-step: near fore paw reaching on, far one back; hind feet apart. */
const STEP = { foreNear: PLUMB - 0.42, foreFar: PLUMB + 0.3, hindNear: PLUMB + 0.34, hindFar: PLUMB - 0.3 } as const;

export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.05) / 0.35))));

function swallowedRat(t: number): RatPose {
  const a = headU(t);
  const fore = ramp(a, 250 * RAT_K, 380 * RAT_K);
  const hind = ramp(a, 470 * RAT_K, 640 * RAT_K);
  const go = ramp(t, BITE_AT - 0.1, BITE_AT + 0.25);
  const paddle = Math.sin(2 * Math.PI * 3.6 * t) * 0.4 * go;
  const kick = t > KICK_AT - 0.2 && t < KICK_AT + 0.12 ? Math.sin(((t - KICK_AT + 0.2) / 0.32) * Math.PI) : 0;
  const mix = (still: number, moving: number): number => lerp(still, moving, go);
  return {
    x: 0, y: 0, tilt: TILT, alarm: true,
    foreNear: mix(STEP.foreNear, PLUMB - 0.1 + paddle) * (1 - fore) + fore * 1.4,
    foreFar: mix(STEP.foreFar, PLUMB + 0.1 - paddle) * (1 - fore) + fore * 1.45,
    hindNear: mix(STEP.hindNear, PLUMB + 0.1 + 0.7 * paddle) * (1 - hind) + hind * 1.45 + 0.35 * kick,
    hindFar: mix(STEP.hindFar, PLUMB - 0.1 - 0.7 * paddle) * (1 - hind) + hind * 1.5 - 0.4 * kick,
    hindBack: 110 * RAT_K * hind,
    shudder: heaveAt(t), bob: 0, shadow: 1 - ramp(a, 560 * RAT_K, 700 * RAT_K),
    tail: { curl: 1 - ramp(t, BITE_AT, 2.2) * 0.75, lash: ramp(t, BITE_AT, 1.4), phase: t, inside: tailIn(t), lipsU: headU(t) },
  };
}

/** The next one scurrying in along the row, nose first: how far short of its place it still is. */
const SCURRY: readonly Key[] = [
  { t: NEXT_AT, at: -1250, rate: 620 },
  { t: 9.6, at: -150, rate: 380 },
  { t: FREEZE_AT, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];
const STRIDE_HZ = 4.2;

function nextRat(t: number): RatPose {
  const run = curveAt(SCURRY, t);
  const stop = ramp(t, FREEZE_AT - 0.16, FREEZE_AT);
  const ph = 2 * Math.PI * STRIDE_HZ * t;
  const s = Math.sin(ph) * 0.55;
  const c = Math.cos(ph) * 0.5;
  const legs = {
    foreNear: lerp(PLUMB + s, STEP.foreNear, stop),
    foreFar: lerp(PLUMB - s, STEP.foreFar, stop),
    hindNear: lerp(PLUMB - c, STEP.hindNear, stop),
    hindFar: lerp(PLUMB + c, STEP.hindFar, stop),
  };
  const curl = ramp(t, FREEZE_AT - 0.05, SPOT_AT + 0.2);
  return {
    x: DRIFT.x + run.at * Math.cos(Math.PI - TILT) * -1,
    y: DRIFT.y + run.at * Math.sin(Math.PI - TILT) * -1,
    tilt: TILT, alarm: t >= FREEZE_AT - 0.02, ...legs,
    hindBack: 0, shudder: 0, bob: 7 * Math.abs(Math.sin(ph)) * (1 - stop), shadow: 1,
    tail: { curl: 0.25 + 0.75 * curl, lash: 0.6 * (1 - stop), phase: t * 1.6, inside: 0, lipsU: 0 },
  };
}

/** The rat in play at time t, if any. */
export function ratAt(t: number): RatPose | null {
  if (t < GULP_AT - 0.02) return swallowedRat(t);
  return t >= NEXT_AT ? nextRat(t) : null;
}

/** Only the tail still out (for the test and the audio). */
export const onlyTailLeft = (t: number): boolean => t > KICK_AT + 0.1 && t < GULP_AT && tailIn(t) < TAIL_LEN;
export const slurping = (t: number): boolean => t >= SLURP_FROM && t < GULP_AT;

// ---------------------------------------------------------------- its tail

const T_STEP = 6;

/** A rat place `a` along its axis, `down` world units below it, in the world. */
export function ratPoint(r: RatPose, a: number, down: number): Pt {
  const [cos, sin] = [Math.cos(-r.tilt), Math.sin(-r.tilt)];
  const lx = -a;
  return { x: r.x + lx * cos - down * sin, y: r.y + r.bob * -1 + lx * sin + down * cos };
}

/** The tail's bend per world unit at place `s` along it (0 the root). */
function bendAt(tp: TailPose, s: number, t: number): number {
  const u = s / TAIL_LEN;
  // Curled: it rises off the ground behind the rump and rolls over at the tip.
  const curl = (tp.curl / RAT_K) * (0.0105 * ramp(u, 0.03, 0.14) * (1 - ramp(u, 0.5, 0.66)) + 0.006 * ramp(u, 0.72, 0.98));
  const lash = (tp.lash / RAT_K) * 0.0045 * Math.sin(s / (55 * RAT_K) - tp.phase * 11) * ramp(u, 0.05, 0.3);
  // Pulled in: the slurp whips what's left from side to side, the tip hardest.
  const pull = tp.inside > 0 && tp.inside < TAIL_LEN ? (0.0085 / RAT_K) * Math.sin(s / (38 * RAT_K) - t * 34) * (0.4 + u) : 0;
  return curl + lash + pull;
}

/** The tail's spine from where it shows (the root on the rump, or the snake's lips) to the tip, with each point's place along it. */
export function tailSpine(r: RatPose, t: number): readonly (Pt & { readonly s: number })[] {
  const tp = r.tail;
  if (tp.inside >= TAIL_LEN - 2) return [];
  const gone = tp.inside > 0;
  const from = gone ? pathAt(tp.lipsU) : ratPoint(r, TAIL_ROOT, 22 * RAT_K);
  // Straight back along the body's axis (the way the path runs on), turning up as it curls.
  let heading = gone ? pathAt(tp.lipsU).heading : Math.PI - r.tilt;
  let p: Pt = from;
  const pts = [{ ...p, s: tp.inside }];
  for (let s = tp.inside + T_STEP; s <= TAIL_LEN; s += T_STEP) {
    // Turning "up" on screen from a heading pointing left is turning clockwise: the angle grows.
    heading += bendAt(tp, s, t) * T_STEP;
    p = { x: p.x + Math.cos(heading) * T_STEP, y: p.y + Math.sin(heading) * T_STEP };
    pts.push({ ...p, s });
  }
  return pts;
}

/** Half the tail's width at place `s`: thick at the root, fine at the tip. */
export const tailHalf = (s: number): number => RAT_K * (14 * (1 - s / TAIL_LEN) ** 0.8 + 2);

/** Where its "!" goes: above its head. */
export const alarmAnchor = (r: RatPose): Pt => ratPoint(r, 400 * RAT_K, -250 * RAT_K);

