import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import { DRIFT, pathAt, TILT } from '../gulphen/path';
import type { Pt } from '../sprites';
import { BITE_AT, COY_K, FREEZE_AT, GULP_AT, headU, HEAVE_LEN, HEAVES, HIP_A, KICK_AT, LOOP_S, NEXT_AT, SHOULDER_A, SLURP_FROM, SPOT_AT, TAIL_LEN, TAIL_ROOT, tailIn } from './story';

/**
 * The coyote in play: where it is and how its legs and tail are held.
 * Standing, head out level (frame 1's pose), the tail hanging low behind;
 * bitten, it goes calmly: its feet shift a little at each heave, the
 * forelegs fold back along its chest once the jaws pass its shoulders, the
 * hind legs trail out straight once they pass its hips and go in, and last
 * its bushy tail, slurped in from the lips, the black tip the very last. The
 * next one trots in, legs in diagonal pairs, stops and sees the snake.
 */
export interface CoyotePose {
  /** Its nose in the world, and its axis's tilt (nose up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly alarm: boolean;
  /** Each leg's swing about its shoulder or hip: PLUMB hangs straight down, more trails back, less reaches forward. */
  readonly foreNear: number;
  readonly foreFar: number;
  readonly hindNear: number;
  readonly hindFar: number;
  /** 1 once the forelegs fold back along the chest (the folded sprite); 1 once the hind legs trail straight out behind (the straight sprite). */
  readonly fold: number;
  readonly trail: number;
  /** A ruffle at a heave, 0 .. 1; a trot's lift (world units); the shadow's strength. */
  readonly shudder: number;
  readonly bob: number;
  readonly shadow: number;
  readonly tail: TailPose;
}

export interface TailPose {
  /** How low it hangs, 0 streaming out level (trotting) .. 1 hanging down (standing). */
  readonly droop: number;
  /** A sway travelling down it, 0 .. 1, and its phase. */
  readonly sway: number;
  readonly phase: number;
  /** How much of it is in the snake's mouth (world units), and the rim's path place it goes in at. */
  readonly inside: number;
  readonly lipsU: number;
}

/** The leg swing that stands a leg plumb with the body tilted up by TILT. */
export const PLUMB = TILT;
/** Standing square: the forelegs straight down, the hind feet a little back under the haunch. */
const STAND = { foreNear: PLUMB + 0.02, foreFar: PLUMB - 0.06, hindNear: PLUMB + 0.04, hindFar: PLUMB - 0.04 } as const;
/** Folded, the forelegs lie back along the chest; trailing, the hind legs stream straight out behind. */
const FOLDED = Math.PI / 2 - 0.12;
const TRAILED = Math.PI / 2 + 0.05;

export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h, i) => Math.sin(Math.PI * clamp01((t - h + 0.05) / (HEAVE_LEN[i]! + 0.1)))));

function swallowedCoyote(t: number): CoyotePose {
  const a = headU(t);
  const fore = ramp(a, SHOULDER_A - 50 * COY_K, SHOULDER_A + 40 * COY_K);
  const hind = ramp(a, HIP_A - 40 * COY_K, HIP_A + 60 * COY_K);
  const go = ramp(t, BITE_AT - 0.1, BITE_AT + 0.3);
  // It goes calmly: a slow shift of its weight, the feet hardly lifting.
  const shift = Math.sin(2 * Math.PI * 0.7 * t) * 0.06 * go;
  // The hind legs' last stretch as they go in.
  const last = Math.sin(Math.PI * clamp01((t - KICK_AT + 0.3) / 0.45)) * 0.25;
  return {
    x: 0, y: 0, tilt: TILT, alarm: true,
    foreNear: lerp(STAND.foreNear + shift, FOLDED, fore),
    foreFar: lerp(STAND.foreFar - shift, FOLDED + 0.08, fore),
    hindNear: lerp(STAND.hindNear - shift + 0.12 * fore, TRAILED + last, hind),
    hindFar: lerp(STAND.hindFar + shift + 0.12 * fore, TRAILED - 0.3 + last, hind),
    fold: fore > 0.5 ? 1 : 0, trail: hind > 0.5 ? 1 : 0,
    shudder: heaveAt(t), bob: 0, shadow: 1 - ramp(a, HIP_A - 20 * COY_K, HIP_A + 80 * COY_K),
    tail: { droop: 1 - 0.35 * ramp(a, HIP_A - 100 * COY_K, TAIL_ROOT), sway: ramp(t, BITE_AT, 1.6) * 0.5, phase: t, inside: tailIn(t), lipsU: headU(t) },
  };
}

/** The next one trotting in along the row, nose first: how far short of its place it still is. */
const TROT_IN: readonly Key[] = [
  { t: NEXT_AT, at: -1500, rate: 420 },
  { t: 18.3, at: -150, rate: 260 },
  { t: FREEZE_AT, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];
/** Strides a second, how far each leg swings, and how much each footfall lifts it (world units). */
const TROT_HZ = 2.2;
const TROT_SWING = 0.42;
const TROT_LIFT = 14;

function nextCoyote(t: number): CoyotePose {
  const run = curveAt(TROT_IN, t);
  const stop = ramp(t, FREEZE_AT - 0.45, FREEZE_AT);
  const ph = 2 * Math.PI * TROT_HZ * (t - NEXT_AT);
  const s = Math.sin(ph) * TROT_SWING * (1 - stop);
  // A trot: the near fore and far hind swing together, the far fore and near hind together.
  const legs = {
    foreNear: lerp(PLUMB - s, STAND.foreNear, stop),
    foreFar: lerp(PLUMB + s, STAND.foreFar, stop),
    hindNear: lerp(PLUMB + s, STAND.hindNear, stop),
    hindFar: lerp(PLUMB - s, STAND.hindFar, stop),
  };
  const dir = Math.PI - TILT;
  return {
    x: DRIFT.x - run.at * Math.cos(dir),
    y: DRIFT.y - run.at * Math.sin(dir),
    tilt: TILT, alarm: t >= SPOT_AT - 0.02, ...legs,
    fold: 0, trail: 0, shudder: 0, bob: TROT_LIFT * Math.abs(Math.sin(ph)) * (1 - stop), shadow: 1,
    tail: { droop: 0.55 + 0.45 * stop, sway: 0.6 * (1 - stop), phase: t * 1.4, inside: 0, lipsU: 0 },
  };
}

/** The coyote in play at time t, if any. */
export function coyoteAt(t: number): CoyotePose | null {
  if (t < GULP_AT - 0.02) return swallowedCoyote(t);
  return t >= NEXT_AT ? nextCoyote(t) : null;
}

/** Only the tail still out (for the test and the audio). */
export const onlyTailLeft = (t: number): boolean => t > KICK_AT + 0.15 && t < GULP_AT && tailIn(t) < TAIL_LEN;

// ---------------------------------------------------------------- its tail

const T_STEP = 6;

/** A coyote place `a` along its axis, `down` world units below it, in the world. */
export function coyotePoint(r: CoyotePose, a: number, down: number): Pt {
  const [cos, sin] = [Math.cos(-r.tilt), Math.sin(-r.tilt)];
  const lx = -a;
  return { x: r.x + lx * cos - down * sin, y: r.y - r.bob + lx * sin + down * cos };
}

/** The tail's bend per world unit at place `s` along it (0 the root): hanging, it curves down from the rump and the brush flips a little back at its end. */
function bendAt(tp: TailPose, s: number, t: number): number {
  const u = s / TAIL_LEN;
  // A heading pointing left turns down the screen as it shrinks (anticlockwise on screen).
  const droop = (-tp.droop / COY_K) * (0.0042 * ramp(u, 0.02, 0.15) * (1 - ramp(u, 0.45, 0.65)) - 0.0012 * ramp(u, 0.7, 0.95));
  const level = ((1 - tp.droop) / COY_K) * -0.0008 * ramp(u, 0, 0.3);
  const sway = (tp.sway / COY_K) * 0.0018 * Math.sin(s / (60 * COY_K) - tp.phase * 7) * ramp(u, 0.1, 0.4);
  // Pulled in: the slurp whips what's left from side to side, the tip hardest.
  const pull = tp.inside > 0 && tp.inside < TAIL_LEN ? (0.006 / COY_K) * Math.sin(s / (40 * COY_K) - t * 30) * (0.4 + u) : 0;
  return droop + level + sway + pull;
}

/** The tail's spine from where it shows (the root on the rump, or the snake's lips) to the tip, with each point's place along it. */
export function tailSpine(r: CoyotePose, t: number): readonly (Pt & { readonly s: number })[] {
  const tp = r.tail;
  if (tp.inside >= TAIL_LEN - 2) return [];
  const gone = tp.inside > 0;
  const from = gone ? pathAt(tp.lipsU) : coyotePoint(r, TAIL_ROOT, -30 * COY_K);
  let heading = gone ? pathAt(tp.lipsU).heading : Math.PI - r.tilt - 0.1;
  let p: Pt = from;
  const pts = [{ ...p, s: tp.inside }];
  for (let s = tp.inside + T_STEP; s <= TAIL_LEN; s += T_STEP) {
    heading += bendAt(tp, s, t) * T_STEP;
    p = { x: p.x + Math.cos(heading) * T_STEP, y: p.y + Math.sin(heading) * T_STEP };
    pts.push({ ...p, s });
  }
  return pts;
}

/** Where the black tip starts along the tail, a share of it. */
export const TIP_FROM = 0.82;
/** Half the tail's width at place `s`: slim at the root, a full bushy brush, closing to a point. */
export function tailHalf(s: number): number {
  const u = s / TAIL_LEN;
  return COY_K * (12 + 30 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.88)) ** 0.6);
}

/** Where its "!" goes: above its head. */
export const alarmAnchor = (r: CoyotePose): Pt => coyotePoint(r, 230 * COY_K, -250 * COY_K);
