import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import { DRIFT, pathAt, TILT } from '../gulphen/path';
import type { Pt } from '../sprites';
import { BITE_AT, FREEZE_AT, GULP_AT, headU, HEAVES, HIP_A, LOOP_S, NEXT_AT, SLURP_FROM, SPOT_AT, TAIL_LEN, TAIL_ROOT, tailIn } from './story';

/**
 * The opossum in play: where it is and how its legs and tail are held.
 * Standing on four short legs facing the snake, its long bare tail trailing
 * (frame 1's pose); bitten, it scrabbles; its forelegs go limp and trail
 * back as the jaws pass its shoulders, its hind legs as they pass its hips,
 * and last its tail, slurped in from the lips like spaghetti. The next one
 * waddles in, stops, and looks up at the snake.
 */
export interface OpossumPose {
  /** Its nose in the world, and its axis's tilt (nose up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  /** Hissing, mouth open and teeth showing. */
  readonly alarm: boolean;
  /** Each leg's swing about its shoulder or hip: 0 hanging, positive trailing back. */
  readonly foreNear: number;
  readonly foreFar: number;
  readonly hindNear: number;
  readonly hindFar: number;
  /** How far the hips have slid back along it as the legs trail (world units). */
  readonly hindBack: number;
  /** A ruffle at a heave, 0 .. 1; a waddle's lift off the ground (world units). */
  readonly shudder: number;
  readonly bob: number;
  readonly shadow: number;
  readonly tail: TailPose;
}

export interface TailPose {
  /** How curled its tip is, 0 trailing straight .. 1. */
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

export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.05) / 0.35))));

function swallowedOpossum(t: number): OpossumPose {
  const a = headU(t);
  const fore = ramp(a, 330, 470);
  const hind = ramp(a, HIP_A - 60, HIP_A + 110);
  const go = ramp(t, BITE_AT - 0.1, BITE_AT + 0.25);
  const scrabble = Math.sin(2 * Math.PI * 3.4 * t) * 0.34 * go;
  return {
    x: 0, y: 0, tilt: TILT, alarm: true,
    foreNear: PLUMB + 0.05 + scrabble * (1 - fore) + fore * 1.25,
    foreFar: PLUMB - scrabble * (1 - fore) + fore * 1.3,
    hindNear: PLUMB - 0.05 + 0.7 * scrabble * (1 - hind) + hind * 1.3,
    hindFar: PLUMB + 0.05 - 0.7 * scrabble * (1 - hind) + hind * 1.36,
    hindBack: 70 * hind, bob: 0, shudder: heaveAt(t), shadow: 1 - ramp(a, HIP_A, 860),
    tail: { curl: 1 - ramp(t, BITE_AT, 2.2) * 0.6, lash: ramp(t, BITE_AT, 1.4), phase: t, inside: tailIn(t), lipsU: headU(t) },
  };
}

/** The next one waddling in along the row, nose first: how far short of its place it still is. */
const WALK: readonly Key[] = [
  { t: NEXT_AT, at: -1300, rate: 290 },
  { t: 9.5, at: -120, rate: 150 },
  { t: FREEZE_AT, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];
const STRIDE_HZ = 2.2;

function nextOpossum(t: number): OpossumPose {
  const run = curveAt(WALK, t);
  const halt = ramp(t, FREEZE_AT - 0.35, FREEZE_AT);
  const ph = 2 * Math.PI * STRIDE_HZ * (t - NEXT_AT);
  const stride = Math.sin(ph) * 0.5 * (1 - halt);
  const legs = {
    foreNear: lerp(PLUMB + stride, PLUMB + 0.05, halt),
    foreFar: lerp(PLUMB - stride, PLUMB, halt),
    hindNear: lerp(PLUMB - stride, PLUMB - 0.05, halt),
    hindFar: lerp(PLUMB + stride, PLUMB + 0.05, halt),
  };
  const curl = ramp(t, FREEZE_AT - 0.05, SPOT_AT + 0.3);
  return {
    x: DRIFT.x - run.at * Math.cos(Math.PI - TILT),
    y: DRIFT.y - run.at * Math.sin(Math.PI - TILT),
    tilt: TILT, alarm: t >= FREEZE_AT - 0.02, ...legs,
    hindBack: 0, shudder: 0, bob: 9 * Math.abs(Math.sin(ph)) * (1 - halt), shadow: 1,
    tail: { curl: 0.2 + 0.8 * curl, lash: 0.4 * (1 - halt), phase: t * 1.6, inside: 0, lipsU: 0 },
  };
}

/** The opossum in play at time t, if any. */
export function opossumAt(t: number): OpossumPose | null {
  if (t < GULP_AT - 0.02) return swallowedOpossum(t);
  return t >= NEXT_AT ? nextOpossum(t) : null;
}

/** Only the tail still out (for the test and the audio). */
export const onlyTailLeft = (t: number): boolean => t > 4.2 && t < GULP_AT && tailIn(t) < TAIL_LEN;
export const slurping = (t: number): boolean => t >= SLURP_FROM && t < GULP_AT;

// ---------------------------------------------------------------- its tail

const T_STEP = 6;

/** An opossum place `a` along its axis, `down` world units below it, in the world. */
export function opossumPoint(r: OpossumPose, a: number, down: number): Pt {
  const [cos, sin] = [Math.cos(-r.tilt), Math.sin(-r.tilt)];
  const lx = -a;
  return { x: r.x + lx * cos - down * sin, y: r.y - r.bob + lx * sin + down * cos };
}

/** The tail's bend per world unit at place `s` along it (0 the root): it hangs low behind the rump, the tip curling up. */
function bendAt(tp: TailPose, s: number, t: number): number {
  const u = s / TAIL_LEN;
  const hang = -0.0014 * ramp(u, 0.02, 0.3) * (1 - ramp(u, 0.45, 0.7));
  const curl = tp.curl * 0.0095 * ramp(u, 0.7, 0.98);
  const lash = tp.lash * 0.003 * Math.sin(s / 70 - tp.phase * 10) * ramp(u, 0.05, 0.3);
  // Pulled in: the slurp whips what's left from side to side.
  const pull = tp.inside > 0 && tp.inside < TAIL_LEN ? 0.007 * Math.sin(s / 46 - t * 34) * (0.4 + u) : 0;
  return hang + curl + lash + pull;
}

/** The tail's spine from where it shows (the root on the rump, or the snake's lips) to the tip, with each point's place along it. */
export function tailSpine(r: OpossumPose, t: number): readonly (Pt & { readonly s: number })[] {
  const tp = r.tail;
  if (tp.inside >= TAIL_LEN - 2) return [];
  const gone = tp.inside > 0;
  const from = gone ? pathAt(tp.lipsU) : opossumPoint(r, TAIL_ROOT, 6);
  let heading = gone ? pathAt(tp.lipsU).heading : Math.PI - r.tilt;
  let p: Pt = from;
  const pts = [{ ...p, s: tp.inside }];
  for (let s = tp.inside + T_STEP; s <= TAIL_LEN; s += T_STEP) {
    heading += bendAt(tp, s, t) * T_STEP;
    p = { x: p.x + Math.cos(heading) * T_STEP, y: p.y + Math.sin(heading) * T_STEP };
    pts.push({ ...p, s });
  }
  return pts;
}

/** Half the tail's width at place `s`: thick at the root, thinning to the tip. */
export const tailHalf = (s: number): number => 15 - 9 * (s / TAIL_LEN);

/** Where its "!" goes: above its head. */
export const alarmAnchor = (r: OpossumPose): Pt => opossumPoint(r, 150, -250);
