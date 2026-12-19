import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import { DRIFT, pathAt, TILT } from '../gulphen/path';
import type { Pt } from '../sprites';
import {
  BITE_AT, CROUCH_AT, FOX_K, FREEZE_AT, GULP_AT, headU, HEAVES, HIP_A, kickAt, KICK_AT, LEAP_AT, LOOP_S, NEXT_AT, SLURP_FROM, SPOT_AT, TAIL_LEN, TAIL_ROOT, tailIn,
} from './story';

/**
 * The fox in play: where it is and how its legs and brush are held.
 * Gripped by the head and shoulders it braces, forelegs planted out in
 * front, hind legs pushed back, the brush held out with its tip up (frame
 * 1's pose); before each heave its hind legs scrabble back for grip; its
 * forelegs fold back as the jaws pass its shoulders, its hind legs trail
 * as they pass its hips, kick once more and go in; last the brush, slurped
 * in from the lips, the white tip the very last. The next fox trots in,
 * crouches with its ears pricked, then dives in the high mousing pounce
 * (the game fox's own move), lands nose down, looks up and sees the snake.
 */
export interface FoxPose {
  /** Its nose in the world, and its axis's tilt (nose up when positive). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly alarm: boolean;
  /** Each leg's swing about its shoulder or hip: 0 along the body's down, positive trailing back, negative reaching forward. */
  readonly foreNear: number;
  readonly foreFar: number;
  readonly hindNear: number;
  readonly hindFar: number;
  /** How far the hips have slid back along it as the legs trail (world units). */
  readonly hindBack: number;
  /** 1 once the forelegs have folded back past the lips, else 0. */
  readonly foreIn: number;
  /** 1 once the hind legs trail straight out behind it (the straight-leg sprite), else 0. */
  readonly trail: number;
  /** A ruffle at a heave, 0 .. 1; how far it is lifted (world units: a leap up, negative for a crouch or a nose dive). */
  readonly shudder: number;
  readonly bob: number;
  readonly shadow: number;
  readonly tail: TailPose;
}

export interface TailPose {
  /** How it's held, 0 streaming out straight .. 1 out with the tip curving up (frame 1). */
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
/** Braced against the pull: forelegs planted forward, hind legs pushed back. */
const BRACE = { foreNear: PLUMB - 0.3, foreFar: PLUMB - 0.18, hindNear: PLUMB + 0.22, hindFar: PLUMB + 0.08 } as const;
/** How far back a scrabble swings the hind legs. */
const DIG_SWING = 0.5;

export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.05) / 0.35))));

function swallowedFox(t: number): FoxPose {
  const a = headU(t);
  const fore = ramp(a, 262 * FOX_K, 340 * FOX_K);
  const hind = ramp(a, HIP_A - 40 * FOX_K, HIP_A + 130 * FOX_K);
  const go = ramp(t, BITE_AT - 0.1, BITE_AT + 0.25);
  const scrabble = Math.sin(2 * Math.PI * 2.6 * t) * 0.14 * go;
  const kick = kickAt(t);
  const mix = (still: number, moving: number): number => lerp(still, moving, go);
  return {
    x: 0, y: 0, tilt: TILT, alarm: true,
    foreNear: mix(BRACE.foreNear, BRACE.foreNear - 0.2 * scrabble) * (1 - fore) + fore * 1.4,
    foreFar: mix(BRACE.foreFar, BRACE.foreFar + 0.2 * scrabble) * (1 - fore) + fore * 1.45,
    hindNear: mix(BRACE.hindNear, BRACE.hindNear + scrabble) * (1 - hind) + hind * (Math.PI / 2) + DIG_SWING * kick,
    hindFar: mix(BRACE.hindFar, BRACE.hindFar - scrabble) * (1 - hind) + hind * (Math.PI / 2 + 0.12) + 0.9 * DIG_SWING * kick,
    hindBack: 90 * FOX_K * hind, foreIn: fore > 0.5 ? 1 : 0, trail: hind > 0.5 ? 1 : 0,
    shudder: heaveAt(t), bob: 0, shadow: 1 - ramp(a, HIP_A, 700 * FOX_K),
    tail: { curl: 1 - ramp(t, BITE_AT, 2.2) * 0.45, lash: ramp(t, BITE_AT, 1.4), phase: t, inside: tailIn(t), lipsU: headU(t) },
  };
}

/** The next one along the row, nose first: how far short of its place it still is. A trot, a stop to crouch, the pounce. */
const LEAP_FROM = -430 * FOX_K;
const RUN: readonly Key[] = [
  { t: NEXT_AT, at: -1300 * FOX_K, rate: 800 },
  { t: CROUCH_AT, at: LEAP_FROM, rate: 0 },
  { t: LEAP_AT, at: LEAP_FROM, rate: 0 },
  { t: FREEZE_AT, at: 0, rate: 500 },
  { t: FREEZE_AT + 0.25, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];
/** Trotting strides a second, and the pounce's height (world units). */
const TROT_HZ = 2.4;
const LEAP_UP = 300 * FOX_K;
/** How far its nose comes down from standing as it dives into the grass. */
const DIVE_DOWN = 220 * FOX_K;
const RECOVER = 0.35;

/** The pounce: 0 at take-off .. 1 as it lands. */
const leapS = (t: number): number => clamp01((t - LEAP_AT) / (FREEZE_AT - LEAP_AT));

function nextFox(t: number): FoxPose {
  const run = curveAt(RUN, t).at;
  const trot = 1 - ramp(t, CROUCH_AT - 0.25, CROUCH_AT);
  const crouch = ramp(t, CROUCH_AT - 0.1, CROUCH_AT + 0.2) * (1 - ramp(t, LEAP_AT - 0.05, LEAP_AT + 0.08));
  const s = leapS(t);
  const air = t > LEAP_AT && t < FREEZE_AT ? 1 : 0;
  const back = ramp(t, FREEZE_AT, FREEZE_AT + RECOVER);
  // In the air: rising nose up, then the dive nose and forepaws first; down at the landing, then it stands up.
  const dive = air ? 0.45 * ramp(t, LEAP_AT, LEAP_AT + 0.15) - 1.45 * s ** 1.4 : t >= FREEZE_AT ? -1 * (1 - back) : 0;
  const lift = air ? LEAP_UP * 4 * s * (1 - s) - DIVE_DOWN * s * s * (3 - 2 * s) : t >= FREEZE_AT ? -DIVE_DOWN * (1 - back) : 0;
  const ph = 2 * Math.PI * TROT_HZ * (t - NEXT_AT);
  const stride = 0.42 * Math.sin(ph) * trot;
  const tilt = TILT + dive - 0.06 * crouch;
  const plumb = tilt;
  const legs = {
    foreNear: plumb - 0.05 + stride - 0.45 * crouch,
    foreFar: plumb - 0.05 - stride - 0.4 * crouch,
    hindNear: plumb + 0.05 - stride + 0.4 * crouch,
    hindFar: plumb + 0.05 + stride + 0.35 * crouch,
  };
  // Mid-pounce the forelegs reach down past its nose and the hind legs stretch out behind.
  const reach = air ? Math.sin(Math.PI * Math.min(1, s * 1.15)) ** 0.5 : 0;
  const land = t >= FREEZE_AT ? 1 - back : 0;
  const pose = {
    foreNear: lerp(lerp(legs.foreNear, -1.25, Math.max(reach, land)), BRACE.foreNear, back),
    foreFar: lerp(lerp(legs.foreFar, -1.1, Math.max(reach, land)), BRACE.foreFar, back),
    hindNear: lerp(lerp(legs.hindNear, 1.15, reach), BRACE.hindNear, back),
    hindFar: lerp(lerp(legs.hindFar, 1.25, reach), BRACE.hindFar, back),
  };
  const curl = ramp(t, FREEZE_AT + 0.05, SPOT_AT + 0.35);
  return {
    x: DRIFT.x + run * Math.cos(Math.PI - TILT) * -1,
    y: DRIFT.y + run * Math.sin(Math.PI - TILT) * -1,
    tilt, alarm: t >= SPOT_AT - 0.02, ...pose,
    hindBack: 0, foreIn: 0, trail: 0, shudder: 0, bob: lift - 22 * crouch + 10 * Math.abs(Math.sin(ph)) * trot, shadow: 1,
    tail: { curl: 0.1 + 0.9 * curl, lash: 0.6 * (1 - curl), phase: t * 1.4, inside: 0, lipsU: 0 },
  };
}

/** The fox in play at time t, if any. */
export function foxAt(t: number): FoxPose | null {
  if (t < GULP_AT - 0.02) return swallowedFox(t);
  return t >= NEXT_AT ? nextFox(t) : null;
}

/** Only the brush still out (for the test and the audio). */
export const onlyTailLeft = (t: number): boolean => t > KICK_AT + 0.1 && t < GULP_AT && tailIn(t) < TAIL_LEN;
export const slurping = (t: number): boolean => t >= SLURP_FROM && t < GULP_AT;

// ---------------------------------------------------------------- its brush

const T_STEP = 6;

/** A fox place `a` along its axis, `down` world units below it, in the world. */
export function foxPoint(r: FoxPose, a: number, down: number): Pt {
  const [cos, sin] = [Math.cos(-r.tilt), Math.sin(-r.tilt)];
  const lx = -a;
  return { x: r.x + lx * cos - down * sin, y: r.y - r.bob + lx * sin + down * cos };
}

/** The brush's bend per world unit at place `s` along it (0 the root): held out, it droops from the rump and sweeps up to the white tip. */
function bendAt(tp: TailPose, s: number, t: number): number {
  const u = s / TAIL_LEN;
  const k = 1 / FOX_K;
  const held = tp.curl * k * (-0.0016 * (1 - ramp(u, 0.1, 0.2)) + 0.0056 * ramp(u, 0.18, 0.32) * (1 - ramp(u, 0.85, 0.97)));
  // Streaming out behind as it runs: nearly straight, the tip lifted.
  const stream = (1 - tp.curl) * k * (-0.0006 * (1 - ramp(u, 0.2, 0.4)) + 0.0012 * ramp(u, 0.6, 0.9));
  const lash = tp.lash * k * 0.0026 * Math.sin(s / (90 * FOX_K) - tp.phase * 9) * ramp(u, 0.05, 0.3);
  // Pulled in: the slurp whips what's left from side to side, the tip hardest.
  const pull = tp.inside > 0 && tp.inside < TAIL_LEN ? 0.006 * k * Math.sin(s / (60 * FOX_K) - t * 30) * (0.4 + u) : 0;
  return held + stream + lash + pull;
}

/** The brush's spine from where it shows (the root on the rump, or the snake's lips) to the tip, with each point's place along it. */
export function tailSpine(r: FoxPose, t: number): readonly (Pt & { readonly s: number })[] {
  const tp = r.tail;
  if (tp.inside >= TAIL_LEN - 2) return [];
  const gone = tp.inside > 0;
  const from = gone ? pathAt(tp.lipsU) : foxPoint(r, TAIL_ROOT, -14 * FOX_K);
  let heading = gone ? pathAt(tp.lipsU).heading : Math.PI - r.tilt + 0.04;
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

/** Where the dark band and the white tip start along the brush, shares of it. */
export const BAND_FROM = 0.72;
export const WHITE_FROM = 0.85;
/** Half the brush's width at place `s`: slim at the root, swelling full and bushy, closing to the white tip. */
export function tailHalf(s: number): number {
  const u = Math.min(1, Math.max(0, s / TAIL_LEN));
  const full = 15 + 37 * Math.sin(Math.PI * 0.92 * u) ** 0.6;
  return FOX_K * full * Math.sqrt(Math.max(0, 1 - ramp(u, 0.84, 1) ** 2));
}

/** Where its "!" goes: above its head. */
export const alarmAnchor = (r: FoxPose): Pt => foxPoint(r, 160 * FOX_K, -290 * FOX_K);
