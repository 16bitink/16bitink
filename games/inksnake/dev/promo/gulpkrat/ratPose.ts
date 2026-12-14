import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import { DRIFT, pathAt, TILT } from '../gulphen/path';
import type { Pt } from '../sprites';
import { BITE_AT, FREEZE_AT, GULP_AT, headU, HEAVES, HIP_A, kickAt, KICK_AT, LOOP_S, NEXT_AT, SLURP_FROM, SPOT_AT, TAIL_LEN, TAIL_ROOT, tailIn, RAT_K } from './story';

/**
 * The kangaroo rat in play: where it is and how its legs and tail are held.
 * Sitting up on its big hind feet, forepaws tucked under its chin, the
 * tufted tail curled up behind (frame 1's pose); bitten, it kicks: before
 * each heave both hind feet fly forward at the snake's face, then go back
 * down; its feet trail back as the jaws pass its hips, kick once more, and
 * go in; last its tail, slurped in from the lips like spaghetti, the tuft
 * the very last. The next one bounds in kangaroo-style on its hind feet,
 * tail streaming out behind for balance, lands, sits up and sees the snake.
 */
export interface RatPose {
  /** Its nose in the world, and its axis's tilt (nose up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly alarm: boolean;
  /** Each leg's swing about its shoulder or hip: 0 hanging, positive trailing back, negative kicking forward. */
  readonly foreNear: number;
  readonly foreFar: number;
  readonly hindNear: number;
  readonly hindFar: number;
  /** How far the hips have slid back along it as the feet trail (world units). */
  readonly hindBack: number;
  /** 1 once the hind legs trail straight out behind it, ankles stretched (the straight-leg sprite), else 0. */
  readonly trail: number;
  /** A ruffle at a heave, 0 .. 1; a hop's lift off the ground (world units). */
  readonly shudder: number;
  readonly bob: number;
  readonly shadow: number;
  readonly tail: TailPose;
}

export interface TailPose {
  /** How curled up it is, 0 streaming out straight .. 1 (frame 1). */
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
/** Sitting up: the hind feet planted a little forward under it, the forepaws tucked up. */
const SIT = { foreNear: PLUMB - 0.75, foreFar: PLUMB - 0.6, hindNear: PLUMB - 0.12, hindFar: PLUMB + 0.06 } as const;
/** How far forward a kick swings the hind legs. */
const KICK_SWING = 0.6;

export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.05) / 0.35))));

function swallowedRat(t: number): RatPose {
  const a = headU(t);
  const fore = ramp(a, 256 * RAT_K, 330 * RAT_K);
  const hind = ramp(a, HIP_A - 40 * RAT_K, HIP_A + 130 * RAT_K);
  const go = ramp(t, BITE_AT - 0.1, BITE_AT + 0.25);
  const scrabble = Math.sin(2 * Math.PI * 3.2 * t) * 0.18 * go;
  const kick = kickAt(t);
  const mix = (still: number, moving: number): number => lerp(still, moving, go);
  // Once the hips are in, a kick throws the trailing feet up and back instead.
  const kickDir = t > KICK_AT - 0.3 ? 0.5 : -KICK_SWING;
  return {
    x: 0, y: 0, tilt: TILT, alarm: true,
    foreNear: mix(SIT.foreNear, SIT.foreNear - 0.3 * scrabble) * (1 - fore) + fore * 1.4,
    foreFar: mix(SIT.foreFar, SIT.foreFar + 0.3 * scrabble) * (1 - fore) + fore * 1.45,
    hindNear: mix(SIT.hindNear, SIT.hindNear + scrabble) * (1 - hind) + hind * (Math.PI / 2) + kickDir * kick,
    hindFar: mix(SIT.hindFar, SIT.hindFar - scrabble) * (1 - hind) + hind * (Math.PI / 2 + 0.12) + kickDir * 0.9 * kick,
    hindBack: 90 * RAT_K * hind, trail: hind > 0.5 ? 1 : 0,
    shudder: heaveAt(t), bob: 0, shadow: 1 - ramp(a, HIP_A, 680 * RAT_K),
    tail: { curl: 1 - ramp(t, BITE_AT, 2.2) * 0.55, lash: ramp(t, BITE_AT, 1.4), phase: t, inside: tailIn(t), lipsU: headU(t) },
  };
}

/** The next one bounding in along the row, nose first: how far short of its place it still is. */
const BOUND: readonly Key[] = [
  { t: NEXT_AT, at: -1250, rate: 560 },
  { t: 9.6, at: -170, rate: 360 },
  { t: FREEZE_AT, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];
/** Hops a second, and how high each one lifts it, world units. */
const HOP_HZ = 2.6;
const HOP_LIFT = 110;

function nextRat(t: number): RatPose {
  const run = curveAt(BOUND, t);
  const land = ramp(t, FREEZE_AT - 0.2, FREEZE_AT);
  const ph = 2 * Math.PI * HOP_HZ * (t - NEXT_AT);
  const air = Math.abs(Math.sin(ph / 2));
  // Airborne the legs stretch out back and the forepaws tuck; on the ground the feet land forward under it.
  const legs = {
    foreNear: lerp(PLUMB - 0.9, SIT.foreNear, land),
    foreFar: lerp(PLUMB - 0.75, SIT.foreFar, land),
    hindNear: lerp(PLUMB + 1.1 * air - 0.2, SIT.hindNear, land),
    hindFar: lerp(PLUMB + 1.1 * air - 0.1, SIT.hindFar, land),
  };
  const curl = ramp(t, FREEZE_AT - 0.05, SPOT_AT + 0.3);
  return {
    x: DRIFT.x + run.at * Math.cos(Math.PI - TILT) * -1,
    y: DRIFT.y + run.at * Math.sin(Math.PI - TILT) * -1,
    tilt: TILT, alarm: t >= FREEZE_AT - 0.02, ...legs,
    hindBack: 0, trail: 0, shudder: 0, bob: HOP_LIFT * air * (1 - land), shadow: 1,
    tail: { curl: 0.15 + 0.85 * curl, lash: 0.5 * (1 - land), phase: t * 1.6, inside: 0, lipsU: 0 },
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
  return { x: r.x + lx * cos - down * sin, y: r.y - r.bob + lx * sin + down * cos };
}

/** The tail's bend per world unit at place `s` along it (0 the root): curled, it sweeps up behind the rump and the tuft droops over. */
function bendAt(tp: TailPose, s: number, t: number): number {
  const u = s / TAIL_LEN;
  const curl = (tp.curl / RAT_K) * (0.0072 * ramp(u, 0.02, 0.1) * (1 - ramp(u, 0.45, 0.6)) - 0.0022 * ramp(u, 0.66, 0.85));
  // Streaming out for balance, it lifts a little and the tip flicks up.
  const stream = ((1 - tp.curl) / RAT_K) * (0.0012 * ramp(u, 0, 0.2) * (1 - ramp(u, 0.3, 0.5)) + 0.0016 * ramp(u, 0.7, 0.95));
  const lash = (tp.lash / RAT_K) * 0.0035 * Math.sin(s / (70 * RAT_K) - tp.phase * 10) * ramp(u, 0.05, 0.3);
  // Pulled in: the slurp whips what's left from side to side, the tuft hardest.
  const pull = tp.inside > 0 && tp.inside < TAIL_LEN ? (0.0075 / RAT_K) * Math.sin(s / (46 * RAT_K) - t * 34) * (0.4 + u) : 0;
  return curl + stream + lash + pull;
}

/** The tail's spine from where it shows (the root on the rump, or the snake's lips) to the tip, with each point's place along it. */
export function tailSpine(r: RatPose, t: number): readonly (Pt & { readonly s: number })[] {
  const tp = r.tail;
  if (tp.inside >= TAIL_LEN - 2) return [];
  const gone = tp.inside > 0;
  const from = gone ? pathAt(tp.lipsU) : ratPoint(r, TAIL_ROOT, -6 * RAT_K);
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

/** Where the tuft starts along the tail, a share of it. */
export const TUFT_FROM = 0.72;
/** Half the tail's width at place `s`: slim and furred, then the bushy tuft swelling out and closing to a point. */
export function tailHalf(s: number): number {
  const u = s / TAIL_LEN;
  const slim = RAT_K * (12 - 4 * u);
  if (u < TUFT_FROM) return slim;
  const k = (u - TUFT_FROM) / (1 - TUFT_FROM);
  return slim + 20 * RAT_K * Math.sin(Math.PI * Math.min(1, k * 0.95)) ** 0.7;
}

/** Where its "!" goes: above its head. */
export const alarmAnchor = (r: RatPose): Pt => ratPoint(r, 340 * RAT_K, -290 * RAT_K);
