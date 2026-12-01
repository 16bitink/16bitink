import { bodyProportions } from '../../../src/art/fishArt';
import { growthPointsFor, scoreFor } from '../../../src/logic/sizing';
import type { View, WorldFish } from '../gameplay/fish';
import { shake as gapeShake, viperEyes as gapeEyes } from '../gape/story';
import { lipsOf } from '../gape/swimmer';
import type { Pt } from '../gulplobster/shell';
import {
  BITE_AT, DESSERT_FROM, GULP_AT, HEAVES, insertion, LOOP_S, pullAt, SCALE, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, VIPER_LEN, viperFish, viperJaw, type Caption,
  type SoundCue,
} from '../lure/story';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { BAR_MARKS, GOAL, POINTS_BEFORE } from '../slurp/story';

export type { Caption, Pt, SoundCue, View, WorldFish };
// The viper's side of it is #21's, #59's and #139's, beat for beat: the strike, three heaves, the last slurp, the gulp, the stage-up.
export {
  BAR_MARKS, BITE_AT, DESSERT_FROM, GOAL, GULP_AT, HEAVES, insertion, LOOP_S, POINTS_BEFORE, pullAt, SCALE, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, VIPER_LEN,
  viperFish, viperJaw,
};
export { VIPER_SIZE, viperLength } from '../lure/story';
export { biggerText, captionAlpha, gulpSnap, seam, suction } from '../gape/story';
export { scoreText } from '../slurp/story';
export { anglerAlarm } from '../lure/story';
export { CAPTIONS } from './words';

/**
 * "How did that fit 165": the viperfish of gape/ (#21) and gulplobster/
 * (#139), whose ability is `gape` (logic/abilities.ts: canSwallow lets it eat
 * a 'peer'), against chapter 9's black seadevil (art/fish/species/seadevil.ts):
 * a round black ball of an anglerfish with its needle fangs locked shut and
 * its lure lit. It hangs in the dark fishing with its light, facing away, so
 * the viper takes it from behind: tail first, the ball squeezed into the
 * jaws, the face, the fangs and the lure outside. The lure keeps glowing all
 * the way down and goes in last; then the viper's belly glows from inside.
 *
 *   0     "fits or not?": the jaws round the back of the ball, its eye turned back to the jaws, the "!", the lure bright
 *   0.75  the bite; the ball squeezes into the jaws, a heave at a time (1.9, 2.8, 3.65); its fins paddle, the lure whips about
 *   2.5   FLASH: it flashes its lure in the viper's face (the game's seadevil flashes too); the viper winces
 *   4.0   only the face, the shut fangs and the lure are out
 *   4.55  the last slurp: the face goes in; 4.9 GULP (payoff, 41%), the lure still glowing outside the lips on its rod
 *   5.0   "how did THAT fit"; 5.52 the rod is slurped in like spaghetti, 6.0 pop: the light goes in last
 *   5.6   "Bigger!"; the camera pulls back after it
 *   6.0   the belly glows from inside, blinks at 7.1, fades by 8.2: "there was a light…"
 *   8.6   in the dark ahead, the next lure clicks on; 9.0 "dinner is served… again"; its round black body shows
 *   10.95 its eye turns back; 11.35 "!"; 11.6 the viper strikes, which is frame 1.
 */

// ---------------------------------------------------------------- sizes, as the game has them

/** The seadevil's size: a touch bigger than the viper (51), and so a peer of it. (The game's own is chapter 9's giant; this is a highlight's.) */
export const ANGLER_SIZE = 54;
/** Its body in body units, tail fin's tip to the lower jaw's tip (angler.ts); 0.86 of the viper, and nearly as deep as it is long. */
export const BODY_UNITS = 446;
export const K_L = (0.86 * VIPER_LEN) / BODY_UNITS;
const stageOf = (t: number): number => (t >= SPURT ? SCALE : 1);

// ---------------------------------------------------------------- the mouth's frame

/** A point of the viper's drawing (texture px, facing right) in the world. */
function onViper(v: WorldFish, tex: Pt): Pt {
  const k = v.length / (2 * bodyProportions('viperfish').hl);
  const lx = (tex.x - 128) * k;
  const ly = (tex.y - 128) * k;
  const c = Math.cos(-v.tilt);
  const s = Math.sin(-v.tilt);
  return { x: v.x + v.facing * (lx * c - ly * s), y: v.y + lx * s + ly * c };
}

/** The viper's mouth: origin at the middle of its lips, x out of the mouth, y across it (down), `k` world px per body unit. */
export interface Frame {
  readonly origin: Pt;
  readonly ex: Pt;
  readonly ey: Pt;
  readonly k: number;
}

export function mouthFrame(t: number): Frame {
  const v = viperFish(t);
  const lips = lipsOf('viperfish', viperJaw(t));
  const mid = onViper(v, lips.mid);
  const hinge = onViper(v, lips.hinge);
  const d = Math.hypot(hinge.x - mid.x, hinge.y - mid.y);
  const ex = { x: (mid.x - hinge.x) / d, y: (mid.y - hinge.y) / d };
  return { origin: mid, ex, ey: { x: -ex.y, y: ex.x }, k: K_L * stageOf(t) };
}

export const frameAngle = (f: Frame): number => Math.atan2(f.ex.y, f.ex.x);

export const toWorld = (f: Frame, p: Pt): Pt => ({
  x: f.origin.x + (f.ex.x * p.x + f.ey.x * p.y) * f.k,
  y: f.origin.y + (f.ex.y * p.x + f.ey.y * p.y) * f.k,
});

/** The tips of the viper's jaws in the mouth's frame, body units. */
export function jawTips(t: number): { readonly upper: Pt; readonly lower: Pt } {
  const f = mouthFrame(t);
  const v = viperFish(t);
  const lips = lipsOf('viperfish', viperJaw(t));
  const to = (dy: number): Pt => {
    const w = onViper(v, { x: lips.mid.x, y: lips.mid.y + dy });
    const dx = (w.x - f.origin.x) / f.k;
    const dz = (w.y - f.origin.y) / f.k;
    return { x: dx * f.ex.x + dz * f.ex.y, y: dx * f.ey.x + dz * f.ey.y };
  };
  return { upper: to(-lips.height / 2), lower: to(lips.height / 2) };
}

// ---------------------------------------------------------------- how far in

/** How deep the tail fin's tip is past the lips (body units) at the bite, once only the face is out, and once the chin is in. */
const S_BITE = 200;
export const S_PRE = 372;
export const S_END = 440;
/** Where the heaves leave the viper's insertion (gape/story.ts): the last slurp is the rest. */
const PRE_INS = 0.585;

/** The strike: the jaws already round the tail and the back of the ball on frame 1. */
export const REACH_0 = 205;
const REACH_RATE = 240;
const STRIKE_IN = BITE_AT + 0.3;
const STRIKE_DEPTH: readonly Key[] = [
  { t: 0, at: REACH_0, rate: REACH_RATE },
  { t: 0.3, at: 230 },
  { t: BITE_AT, at: 248 },
  { t: STRIKE_IN, at: S_BITE + (S_PRE - S_BITE) * (0.28 / PRE_INS) ** 1.2, rate: 0 },
];

/** The tail fin's depth in the mouth, body units: dragged in, a step at each heave, then the last slurp takes the rest. */
export function depth(t: number): number {
  if (t < STRIKE_IN) return curveAt(STRIKE_DEPTH, t).at;
  const d = insertion(t);
  if (t < SLURP_AT) return S_BITE + (S_PRE - S_BITE) * clamp01(d / PRE_INS) ** 1.2;
  return S_PRE + (S_END - S_PRE) * clamp01((d - PRE_INS) / (1 - PRE_INS));
}

export const isDessert = (t: number): boolean => t >= DESSERT_FROM;
export const anglerGone = (t: number): boolean => t >= GULP_AT && t < DESSERT_FROM;

/** The next one hangs in the dark fishing, facing away, while the viper closes in from behind: how deep its tail is (negative: out in front of the lips). */
const APPROACH_X: readonly Key[] = [
  { t: DESSERT_FROM, at: -300, rate: 0 },
  { t: 9.6, at: -285 },
  { t: 10.5, at: -225 },
  { t: 11.0, at: -155 },
  { t: 11.35, at: -92, rate: 200 },
  { t: 11.65, at: 0 },
  { t: LOOP_S, at: REACH_0, rate: REACH_RATE },
];
const APPROACH_Y: readonly Key[] = [
  { t: DESSERT_FROM, at: -70 },
  { t: 9.6, at: -60 },
  { t: 10.6, at: -30 },
  { t: 11.3, at: -8 },
  { t: LOOP_S, at: 0, rate: 0 },
];
/** How deep (or far out, negative) the tail's tip is, at any time. */
export const reach = (t: number): number => (isDessert(t) ? curveAt(APPROACH_X, t).at : depth(t));
export const offLine = (t: number): number => (isDessert(t) ? curveAt(APPROACH_Y, t).at : 0);

/** The lure clicks on in the dark ahead; the body under it shows after. */
export const LIGHT_ON = 8.95;
/** Out of the dark: 1 hidden .. 0 in plain view. */
export const murk = (t: number): number => (isDessert(t) ? 1 - ramp(t, 9.2, 10.1) : 0);
/** Its eye: 0 ahead .. 1 turned back to the jaws. */
export const eyeTurn = (t: number): number => (isDessert(t) ? ramp(t, 10.95, 11.2) : 1);
/** Its eye wide. */
export const eyeWide = (t: number): number => (isDessert(t) ? ramp(t, SPOT_AT - 0.03, SPOT_AT + 0.08) : 1);

/** How hard the jaws grip it: none while it is out in the water, all of it from the strike on. */
export const grip = (t: number): number => (isDessert(t) ? ramp(t, 11.5, LOOP_S) : 1);

// ---------------------------------------------------------------- the lure

/** The flash in the viper's face, and the rod's last metres slurped in like spaghetti. */
export const FLASH_AT = 2.5;
export const POKE_FROM = GULP_AT;
export const POKE_PULL = GULP_AT + 0.62;
export const POKE_POP = GULP_AT + 1.1;
/** The rod's length outside the lips at the gulp, body units. */
export const ROD_LEFT = 120;

/** Its light: on through the swallow and the poke, off after the pop, clicking on again for the next one. */
export function lureGlow(t: number): number {
  if (t >= POKE_POP && t < LIGHT_ON) return 0;
  const flicker = 0.06 * Math.sin(2 * Math.PI * 1.75 * t) + 0.03 * Math.sin(2 * Math.PI * 4.25 * t);
  const on = t >= LIGHT_ON ? Math.min(ramp(t, LIGHT_ON, LIGHT_ON + 0.06), 0.45 + 0.55 * ramp(t, LIGHT_ON + 0.25, LIGHT_ON + 0.35)) : 1;
  return on * (0.92 + flicker) + flash(t);
}

/** The flash: a burst of light, 0 .. 1. */
export const flash = (t: number): number => ramp(t, FLASH_AT - 0.06, FLASH_AT) * (1 - ramp(t, FLASH_AT + 0.08, FLASH_AT + 0.5));

/** The rod out of the closed lips after the gulp: how much is out, and its wiggle (radians). */
export function poke(t: number): { readonly out: number; readonly wiggle: number } | null {
  if (t < POKE_FROM || t >= POKE_POP) return null;
  const out = ROD_LEFT * (1 - 0.15 * ramp(t, POKE_PULL - 0.2, POKE_PULL - 0.05) - 0.85 * ramp(t, POKE_PULL, POKE_POP) ** 1.5);
  return { out, wiggle: 0.22 * Math.sin(2 * Math.PI * 2.4 * (t - POKE_FROM)) * (1 + 0.8 * ramp(t, POKE_PULL, POKE_POP)) };
}

/** The swallowed light shining out through the viper's belly: on at the pop, a blink, then fading out. */
export function bellyGlow(t: number): number {
  if (t < POKE_POP - 0.05 || t >= DESSERT_FROM) return 0;
  const on = ramp(t, POKE_POP - 0.05, POKE_POP + 0.08);
  const blink = 1 - 0.85 * Math.max(0, 1 - Math.abs(t - 7.15) / 0.07);
  const pulse = 0.88 + 0.12 * Math.sin(2 * Math.PI * 1.6 * (t - POKE_POP));
  return on * blink * pulse * (1 - ramp(t, 7.4, 8.2));
}

// ---------------------------------------------------------------- the viper

/** The viper's eyes: the heaves' squeeze, and a wince at the flash. */
export function viperEyes(t: number): 'squeeze' | 'happy' | null {
  if (t >= FLASH_AT + 0.02 && t < FLASH_AT + 0.36) return 'squeeze';
  return gapeEyes(t);
}

export function shake(t: number): Pt {
  const g = gapeShake(t);
  const s = t - FLASH_AT;
  if (s < 0 || s > 0.22) return g;
  const amp = 7 * (1 - s / 0.22) ** 2;
  return { x: g.x + amp * Math.sin(s * 120), y: g.y + amp * 0.6 * Math.cos(s * 140) };
}

/** The seadevil in the belly: the swelling's size, centre and length, in body lengths. */
export function viperBelly(t: number): { readonly size: number; readonly at: number; readonly width: number } {
  if (t < GULP_AT) {
    const d = depth(t);
    return { size: Math.min(1.1, Math.max(0, (d - 110) / 240) * 1.1) * ramp(t, 0.3, STRIKE_IN), at: 0.32 + 0.12 * clamp01((d - 110) / 300), width: 0.22 + 0.42 * clamp01((d - 100) / 340) };
  }
  // The gulp lands: the belly balloons (overshooting), then shrinks as it's digested and the viper grows.
  const s = t - GULP_AT;
  const pop = 1 + 0.18 * Math.exp(-6 * s) * Math.sin(16 * s);
  return { size: 1.42 * pop * (1 - ramp(t, 7.6, 9.6)), at: lerp(0.42, 0.5, ramp(t, GULP_AT, 6)), width: 0.62 };
}

export const viperLureGlow = (_t: number): number => 0.22;

// ---------------------------------------------------------------- the camera

/** Screen px per world px before the camera pulls back: the viper about 600 px long, its head and the whole seadevil filling the width. */
export const VIPER_PX = 600;
export const BASE_ZOOM = VIPER_PX / VIPER_LEN;

/** Where the viper's lips are on screen, x, over the loop. */
const LIPS_X: readonly { readonly t: number; readonly at: number }[] = [
  { t: 0, at: 300 },
  { t: 1.5, at: 390 },
  { t: 3.4, at: 440 },
  { t: 4.6, at: 520 },
  { t: 5.8, at: 690 },
  { t: 6.5, at: 790 },
  { t: 8.2, at: 560 },
  { t: 9.2, at: 245 },
  { t: 10.8, at: 255 },
  { t: 11.5, at: 290 },
  { t: LOOP_S, at: 300 },
];
/** Closer in for the strike: the jaws and the ball share the frame. */
const STRIKE_ZOOM = 1.22;
/** The camera backs off while the next one hangs in the dark (all of it and its lure in view), then closes in on the strike. */
const ZOOM_EXTRA: readonly Key[] = [
  { t: 0, at: STRIKE_ZOOM, rate: 0 },
  { t: 1.5, at: 1.05, rate: 0 },
  { t: 8.2, at: 1 },
  { t: 9.1, at: 0.74 },
  { t: 10.1, at: 0.78 },
  { t: 10.8, at: 0.86 },
  { t: 11.35, at: 0.92 },
  { t: LOOP_S, at: STRIKE_ZOOM, rate: 0 },
];
export const zoomExtra = (t: number): number => curveAt(ZOOM_EXTRA, t).at;

const LEAD: readonly Key[] = LIPS_X.map((k, i, all) => {
  const z = zoomExtra(k.t);
  return { t: k.t, at: (540 - k.at + (VIPER_PX / 2) * z) / (VIPER_PX * z), ...(i === 0 || i === all.length - 1 ? { rate: 0 } : {}) };
});

/** The viper's path followed past the loop's ends, scaled as the camera's zoom repeats. */
function viperUnwrapped(t: number): Pt {
  let k = Math.floor(t / LOOP_S);
  if (t - k * LOOP_S >= LOOP_S) k += 1;
  const f = viperFish(Math.max(0, t - k * LOOP_S));
  const s = SCALE ** k;
  return { x: f.x * s, y: f.y * s };
}

export function viewAt(t: number): View {
  const pull = pullAt(t);
  // The camera trails the viper by a beat (an average over the last half second), so the strike moves on screen.
  const n = 10;
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const p = viperUnwrapped(t - (0.5 * i) / (n - 1));
    x += p.x / n;
    y += p.y / n;
  }
  const lead = curveAt(LEAD, t).at * VIPER_LEN * SCALE ** pull;
  // A little lower in the frame for the strike: the lure stays clear of the caption.
  const low = isDessert(t) ? ramp(t, 11.1, LOOP_S) : 1 - ramp(t, 0, 1.5);
  return { x: x + lead, y: y + (0.02 - 0.1 * low) * VIPER_LEN * SCALE ** pull, zoom: BASE_ZOOM * SCALE ** -pull * zoomExtra(t) };
}

// ---------------------------------------------------------------- the score and the bar

/** The score for the meal, and the growth points it is worth, as the game counts them. */
export const SCORE_TEXT = `+${scoreFor(ANGLER_SIZE, 1)}`;
export const MEAL_POINTS = growthPointsFor(ANGLER_SIZE);

/** The growth bar: a few points short of the last stage, past its mark with the seadevil; hidden at the seam. */
export function growthBar(t: number): { readonly fill: number; readonly alpha: number } {
  const fill = lerp(POINTS_BEFORE, POINTS_BEFORE + MEAL_POINTS, ramp(t, GULP_AT, GULP_AT + 0.4)) / GOAL;
  return { fill, alpha: window01(t, 1.45, 8.6, 0.4) };
}
