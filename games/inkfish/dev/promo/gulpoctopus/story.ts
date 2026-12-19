import { clamp01, lerp, ramp, window01 } from '../short';

/**
 * "Fits or not?": a giant grouper sucks a giant Pacific octopus in whole, and
 * the octopus pours back out of the grouper's gill slit, inks and jets off.
 * Silent: captions and the game's own sound effects. The loop closes with the
 * octopus drifting back to where it hung in frame 1 as the ink clears.
 *
 *   0     frame 1: the open-mouthed grouper, the octopus hanging in front of it, its "!", "fits or not?"
 *   1.2   the mouth opens wide, the water rushes in; the octopus is dragged to the lips
 *   2.0   arms braced on the lips, then in head first; 3.5 GULP: the jaws snap shut
 *   3.7   "how did THAT fit": an arm-shaped bulge wriggles in the throat
 *   6.6   one arm pokes out of the gill slit; 8.3 the octopus pours out of it
 *   10.8  ink, and it jets off right; 11.4 the fact; the grouper wonders, "?"
 *   17    the ink thins; the octopus drifts back to its spot (frame 1)
 */

export const LOOP_S = 25.5;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seconds as a signed offset from the loop point: a beat at the very start can also be seen just before the end. */
const around = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

export const GROUPER_LEN = 760;
/** The camera: the whole scene is drawn this much bigger about (540, PIVOT_Y), and that point sits at CAM_Y on screen. */
export const ZOOM = 1.3;
export const PIVOT_Y = 900;
export const CAM_Y = 960;
export const GROUPER_HOME = { x: 345, y: 900 } as const;
export const OCTO_HOME = { x: 760, y: 860 } as const;
/** Where the octopus ends up in the grouper's mouth, screen px. */
export const MOUTH_IN = { x: 560, y: 930 } as const;
/** Where it pours out to and floats, under the grouper's chin. */
export const FREE_AT = { x: 700, y: 1230 } as const;
export const OFF_RIGHT = { x: 1380, y: 940 } as const;

export const LUNGE_AT = 1.2;
export const SUCK_AT = 1.5;
export const GULP_AT = 3.5;
export const POKE_AT = 6.6;
export const POUR_AT = 8.3;
export const POUR_END = 10.2;
export const INK_AT = 10.8;
export const GONE_AT = 12.3;
export const BACK_AT = 17.2;
export const SETTLE_AT = 23.4;
export const PUZZLE_AT = 11.6;

const cycle = (t: number, n: number): number => Math.sin((2 * Math.PI * n * t) / LOOP_S);
const easeIn = (u: number): number => clamp01(u) ** 2;
const easeOut = (u: number): number => 1 - (1 - clamp01(u)) ** 3;

// ---------------------------------------------------------------- the grouper

export interface GrouperPose { readonly x: number; readonly y: number; readonly tilt: number; readonly beat: number; readonly effort: number }

export function grouperAt(t: number): GrouperPose {
  const lunge = ramp(t, LUNGE_AT, SUCK_AT + 0.5) * (1 - ramp(t, GULP_AT, GULP_AT + 1.5));
  const puzzled = ramp(t, PUZZLE_AT, PUZZLE_AT + 0.8) * (1 - ramp(t, 16, 18));
  return {
    x: GROUPER_HOME.x + 38 * lunge,
    y: GROUPER_HOME.y + 7 * cycle(t, 6) + 8 * puzzled,
    tilt: -0.05 * lunge + 0.05 * puzzled * cycle(t, 12),
    beat: (2 * Math.PI * 13 * t) / LOOP_S,
    effort: 0.25 + 0.5 * lunge,
  };
}

/** Jaw opening: half open in frame 1, wide for the strike, shut on the gulp, hanging a little open while it wonders. */
export function grouperJaw(t: number): number {
  const rest = 0.4;
  const wide = ramp(t, LUNGE_AT, LUNGE_AT + 0.45) * (1 - ramp(t, GULP_AT - 0.25, GULP_AT));
  const chew = [4.3, 5.1].reduce((s, c) => s + 0.1 * window01(t, c - 0.2, c + 0.2, 0.1), 0);
  const startled = ramp(t, POUR_AT + 0.9, POUR_AT + 1.5);
  const settle = ramp(t, 16, SETTLE_AT);
  const closed = ramp(t, GULP_AT - 0.25, GULP_AT);
  const open = lerp(rest, 0.95, wide);
  if (t < GULP_AT) return t < LUNGE_AT + 0.45 ? open : lerp(0.95, 0, closed);
  if (t < POUR_AT) return chew;
  return lerp(lerp(0, rest, startled), rest, settle);
}

export interface Belly { readonly size: number; readonly at: number; readonly width: number }

/** The octopus inside: swells as it goes down, balloons on the gulp, goes down as it pours out of the gill. */
export function grouperBelly(t: number): Belly {
  const fill = ramp(t, 2.4, GULP_AT);
  const s = Math.max(0, t - GULP_AT);
  const pop = t >= GULP_AT ? 1 + 0.14 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  const out = 1 - ramp(t, POUR_AT, POUR_AT + 0.8);
  // Once swallowed the octopus works its way up into the throat and squirms there: the lump slides and its size throbs.
  const settle = ramp(t, GULP_AT + 0.2, GULP_AT + 1.4);
  const squirm = settle * (1 - ramp(t, POKE_AT, POKE_AT + 1));
  const at = lerp(0.46, 0.33, settle) + 0.03 * Math.sin(t * 3.1) * squirm;
  const width = lerp(0.4, 0.34, settle);
  const size = lerp(0.2, 0.5, settle) * fill * pop * out * (1 + 0.15 * Math.sin(t * 5.3) * squirm);
  return { size, at, width };
}

/** The throat bulge: an arm-shaped lump wriggling under the skin, 0 .. 1. */
export const bulgeAt = (t: number): number => ramp(t, GULP_AT + 0.3, GULP_AT + 0.8) * (1 - ramp(t, POKE_AT - 0.3, POKE_AT + 0.4));

/** How far the first arm is out of the gill slit (0 .. 1 of its length), and the second. */
export const pokeAt = (t: number): number => ramp(t, POKE_AT, POKE_AT + 0.7) * (1 - ramp(t, POUR_AT + 1.2, POUR_END));
export const poke2At = (t: number): number => ramp(t, POKE_AT + 0.9, POKE_AT + 1.6) * (1 - ramp(t, POUR_AT + 1.2, POUR_END));

export const SUCTION_FROM = LUNGE_AT;
export const suction = (t: number): number => window01(t, SUCTION_FROM, GULP_AT, 0.3);
export const alarmAt = (t: number): number => {
  const u = around(t);
  return Math.max(0, window01(u, -1.1, 1.25, 0.2));
};
export const puzzleAt = (t: number): number => window01(t, PUZZLE_AT, 17.5, 0.4);
export const shake = (t: number): { readonly x: number; readonly y: number } => {
  const k = Math.max(0, 1 - Math.abs(t - GULP_AT - 0.05) / 0.25);
  return { x: 9 * k * Math.sin(t * 90), y: 6 * k * Math.cos(t * 70) };
};

// ---------------------------------------------------------------- the octopus

export type OctoMode = 'float' | 'suck' | 'inside' | 'pour' | 'free' | 'jet' | 'gone' | 'back';

export interface OctoState {
  readonly mode: OctoMode;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly angle: number;
  /** 0 arms curled .. 1 flung straight out. */
  readonly reach: number;
  readonly gazeX: number;
  readonly brow: number;
  readonly flush: number;
  /** How far out of the slit, 0 .. 1 (pouring). */
  readonly pour: number;
}

const REST_ANGLE = 0.65;
const REST_SCALE = 1.0;

export function octoAt(t: number, slit: { readonly x: number; readonly y: number }): OctoState {
  const bob = { x: 9 * cycle(t, 6), y: 14 * cycle(t, 6) + 5 * cycle(t, 12) };
  const base = { scale: REST_SCALE, angle: REST_ANGLE, reach: 0.25, gazeX: -1, brow: -0.4, flush: 0, pour: 0 };
  if (t < LUNGE_AT) return { ...base, mode: 'float', x: OCTO_HOME.x + bob.x, y: OCTO_HOME.y + bob.y };
  if (t < GULP_AT - 0.1) {
    const p = easeIn(clamp01((t - SUCK_AT) / (GULP_AT - 0.1 - SUCK_AT)));
    const lead = ramp(t, LUNGE_AT, SUCK_AT);
    const fight = Math.sin(t * 24) * (1 - p) * 10 * lead;
    return {
      ...base, mode: 'suck', x: lerp(OCTO_HOME.x + bob.x, MOUTH_IN.x, p), y: lerp(OCTO_HOME.y + bob.y, MOUTH_IN.y, p) + fight,
      scale: lerp(REST_SCALE, 0.62, p), angle: lerp(REST_ANGLE, 1.55, ramp(t, LUNGE_AT, SUCK_AT + 0.4)), reach: lerp(0.25, 1, lead), brow: 1, flush: 0.3 * lead,
    };
  }
  if (t < POUR_AT) return { ...base, mode: 'inside', x: MOUTH_IN.x, y: MOUTH_IN.y };
  if (t < POUR_END) {
    const p = easeOut((t - POUR_AT) / (POUR_END - POUR_AT));
    return {
      ...base, mode: 'pour', x: lerp(slit.x - 18, FREE_AT.x, p), y: lerp(slit.y + 50, FREE_AT.y, p), scale: lerp(0.15, REST_SCALE, p), angle: lerp(0.5, 0.9, p),
      reach: 0.15 + 0.4 * p, gazeX: -1, brow: 0.4, flush: 0.35, pour: p,
    };
  }
  if (t < INK_AT) {
    const shiver = Math.sin(t * 30) * 5 * (1 - ramp(t, INK_AT - 0.4, INK_AT));
    return { ...base, mode: 'free', x: FREE_AT.x + shiver, y: FREE_AT.y + 8 * cycle(t, 6), angle: lerp(0.9, 1.1, ramp(t, POUR_END, INK_AT)), reach: 0.5, brow: 0.8, flush: 0.35 };
  }
  if (t < GONE_AT) {
    const p = easeIn((t - INK_AT - 0.15) / (GONE_AT - INK_AT - 0.15));
    return {
      ...base, mode: 'jet', x: lerp(FREE_AT.x, OFF_RIGHT.x, p), y: lerp(FREE_AT.y, OFF_RIGHT.y, p) - 140 * Math.sin(Math.PI * p * 0.8), scale: REST_SCALE * lerp(1, 0.85, p),
      angle: 1.57 + 0.2 * (1 - p), reach: 0.05, gazeX: 1, brow: 0.5, flush: 0.5,
    };
  }
  if (t < BACK_AT) return { ...base, mode: 'gone', x: OFF_RIGHT.x, y: OFF_RIGHT.y };
  const p = easeOut((t - BACK_AT) / (SETTLE_AT - BACK_AT));
  const slide = 1 - p;
  return {
    ...base, mode: 'back', x: OCTO_HOME.x + bob.x + (OFF_RIGHT.x - OCTO_HOME.x) * slide, y: OCTO_HOME.y + bob.y + (OFF_RIGHT.y - OCTO_HOME.y) * slide,
    angle: lerp(1.57, REST_ANGLE, p), reach: lerp(0.5, 0.25, p), gazeX: lerp(1, -1, ramp(t, SETTLE_AT - 2.2, SETTLE_AT)), brow: lerp(0.3, -0.4, p), flush: 0.2 * slide,
  };
}

export const octoVisible = (t: number): boolean => {
  const m = octoAt(t, { x: 0, y: 0 }).mode;
  return m !== 'inside' && m !== 'gone';
};

/** The ink cloud: seconds since the squirt, or -1 before it. */
export const inkSince = (t: number): number => t - INK_AT;

// ---------------------------------------------------------------- sound

export interface SoundCue { readonly id: import('../../../src/audio/recipes').SfxId; readonly t: number; readonly pitch: number; readonly gain: number; readonly pan: number }
