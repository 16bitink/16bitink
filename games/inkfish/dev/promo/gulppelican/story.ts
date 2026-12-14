import { growthPointsFor, scoreFor } from '../../../src/logic/sizing';
import { BITE_AT, biggerText, captionAlpha, DESSERT_FROM, fangAlarm, GULP_AT, gulpSnap, HEAVES, LOOP_S, SCALE, seam, shake, SLURP_AT, SPOT_AT, SPURT, type Caption, type SoundCue, viperEyes } from '../gape/story';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { BAR_MARKS, GOAL, POINTS_BEFORE, scoreText } from '../slurp/story';
import type { TrevallyPose } from './trevally';

export type { Caption, SoundCue };
export { BAR_MARKS, BITE_AT, biggerText, captionAlpha, DESSERT_FROM, GOAL, GULP_AT, gulpSnap, HEAVES, LOOP_S, POINTS_BEFORE, SCALE, scoreText, seam, shake, SLURP_AT, SPOT_AT, SPURT };

/**
 * "How did that fit a whole pelican": InkFish's birds over sunlit water
 * (logic/birds.ts). A pelican comes in 1.4-2.4 times your size: a hunter that
 * plunges after you. The size rule is checked live (GameScene.updateBirds:
 * relationTo), so once you outgrow one it is a snack you reach by leaping
 * (logic/jump.ts). The game's `jack`, drawn big as a giant trevally, takes a
 * pelican off the sea: the most famous swallower of all, swallowed whole.
 * The series' beats (gape/, gulpgull/):
 *
 *   0     mid-leap at the surface, jaws gaping round the whole pelican: bill shut, pouch slack, legs kicking, eye wide, the "!"
 *   0.75  the bite; it arcs over, 1.45 falls back in with it (splash), the camera follows it under
 *   1.7   it works the pelican round to go in tail first, neck stretched out; 1.9 heave, 2.8 heave, 3.65 heave
 *   1.7   "pelicans swallow fish whole…"
 *   3.65  only its face and long bill stick out, wide-eyed
 *   4.55  the last slurp; 4.9 GULP (payoff, 41%): a pelican-shaped lump, the long bill showing through; one small white feather drifts down
 *   5.0   "how did THAT fit", the score; 5.6 "Bigger!"; the camera eases back
 *   7.5   "not so fun being the snack, huh"
 *   8.3   the next pelican, resting on the sea after a plunge, paddles in; 9.7 "instant karma"
 *   10.9  the trevally's eye turns up under the surface; 11.35 the pelican's "!"; 11.45 it leaps, which is frame 1.
 *
 * Stage px: the waterline is y = 0, the camera zooms about it. Over the loop
 * the fish grows one stage (SCALE times) and the camera pulls back SCALE
 * times and pans on D, so the end is the start, scaled up.
 */

// ---------------------------------------------------------------- sizes, as the game has them

/**
 * The trevally (the game's `jack`, drawn as big as a highlight's) and the
 * pelican. The pelican came in at 1.4 times the size you were (35: the low end
 * of its range, logic/birds.ts), a hunter then; you have grown to 60 since, so
 * at 0.82 of you it is prey (below EDIBLE_RATIO 0.9).
 */
export const FISH_SIZE = 60;
export const FISH_SIZE_WHEN_IT_CAME = 35;
export const PELICAN_SIZE = 49;
/** Own units of the fish (trevally.ts) to stage px at the start, and the pelican's own units (pelican.ts) in fish units. */
export const K0 = 0.72;
export const PEL_K = 1.8;

/** The fish's scale: one growth stage at "Bigger!", with a pop. */
export function fishK(t: number): number {
  const s = t - SPURT;
  const pop = s > 0 ? 0.06 * Math.exp(-7 * s) * Math.sin(18 * s) : 0;
  return K0 * (1 + (SCALE - 1) * ramp(t, SPURT, SPURT + 0.35) + pop);
}

// ---------------------------------------------------------------- the camera

export interface Cam {
  /** Stage x at the frame's middle; the waterline's screen y; screen px per stage px. */
  readonly cx: number;
  readonly sea: number;
  readonly zoom: number;
}

/** The pan over the loop: the end is the start, scaled, moved on by D. */
export const D = 990;
const X0 = -150;
const Y0 = -130;
export const XE = SCALE * X0 + D;
const VX0 = 230;
const VY0 = -250;

const ZOOM: readonly Key[] = [
  { t: 0, at: 1.18, rate: 0 }, { t: 0.5, at: 1.18, rate: 0 }, { t: 1.2, at: 1, rate: 0 }, { t: 2.3, at: 1.28, rate: 0 }, { t: 5.0, at: 1.28, rate: 0 }, { t: 6.0, at: 1, rate: 0 }, { t: 9.2, at: 1 / SCALE, rate: 0 }, { t: 10.9, at: 1 / SCALE, rate: 0 }, { t: LOOP_S, at: 1.18 / SCALE, rate: 0 },
];
const SEA: readonly Key[] = [
  { t: 0, at: 1090, rate: 0 }, { t: 0.9, at: 1070 }, { t: 1.45, at: 760 }, { t: 2.2, at: 300, rate: 0 }, { t: 5.0, at: 300, rate: 0 }, { t: 6.2, at: 410, rate: 0 }, { t: 8.7, at: 900 },
  { t: 11.2, at: 940 }, { t: LOOP_S, at: 1090, rate: 0 },
];
const CX: readonly Key[] = [
  { t: 0, at: 0, rate: 250 }, { t: 0.75, at: 250 }, { t: 1.4, at: 330 }, { t: 2.5, at: 560 }, { t: 4.9, at: 600 }, { t: 6.0, at: 560 }, { t: 7.0, at: 540 }, { t: 9.0, at: 680 },
  { t: 10.8, at: 820 }, { t: LOOP_S, at: D, rate: 250 * SCALE },
];

export function camAt(t: number): Cam {
  return { cx: curveAt(CX, t).at, sea: curveAt(SEA, t).at, zoom: curveAt(ZOOM, t).at };
}

export const toScreen = (c: Cam, p: { readonly x: number; readonly y: number }): { x: number; y: number } => ({ x: 540 + c.zoom * (p.x - c.cx), y: c.sea + c.zoom * p.y });

// ---------------------------------------------------------------- the fish

const FX: readonly Key[] = [
  { t: 0, at: X0, rate: VX0 }, { t: 0.5, at: -10 }, { t: 0.95, at: 90 }, { t: 1.3, at: 165 }, { t: 1.6, at: 225 }, { t: 2.2, at: 275 }, { t: 3.0, at: 300 },
  { t: 4.9, at: 335 }, { t: 6.5, at: 370 }, { t: 8.3, at: 400 }, { t: 9.5, at: XE - 400 }, { t: 10.6, at: XE - 370 }, { t: SPOT_AT, at: XE - 320 },
  { t: 11.72, at: XE - 150 }, { t: LOOP_S, at: XE, rate: SCALE * VX0 },
];
const FY: readonly Key[] = [
  { t: 0, at: Y0, rate: VY0 }, { t: 0.45, at: -280, rate: 0 }, { t: 0.95, at: -225 }, { t: 1.3, at: -60 }, { t: 1.55, at: 110 }, { t: 2.0, at: 320 },
  { t: 2.6, at: 410 }, { t: 4.9, at: 425 }, { t: 6.5, at: 400 }, { t: 8.3, at: 330 }, { t: 9.5, at: 480 }, { t: 10.6, at: 450 }, { t: SPOT_AT, at: 350 },
  { t: 11.72, at: 10 }, { t: LOOP_S, at: SCALE * Y0, rate: SCALE * VY0 },
];
const TILT: readonly Key[] = [
  { t: 0, at: 0.85, rate: -0.4 }, { t: 0.45, at: 0.62 }, { t: 0.95, at: 0.0 }, { t: 1.3, at: -0.5 }, { t: 1.6, at: -0.55 }, { t: 2.1, at: -0.25 },
  { t: 2.7, at: -0.03 }, { t: 4.9, at: 0.02 }, { t: 8.3, at: 0.02 }, { t: 10.6, at: 0.1 }, { t: 11.0, at: 0.25 }, { t: SPOT_AT, at: 0.5 }, { t: 11.72, at: 0.84 },
  { t: LOOP_S, at: 0.85, rate: -0.4 },
];

/** The mouth: wide on frame 1, biting down on the pelican, opening at each heave and the last slurp, shut at the gulp, opening for the next leap. */
const JAW: readonly Key[] = [
  { t: 0, at: 1, rate: 0 }, { t: 0.6, at: 1, rate: 0 }, { t: BITE_AT, at: 0.55, rate: 0 }, { t: SLURP_AT - 0.1, at: 0.55, rate: 0 }, { t: SLURP_AT + 0.05, at: 0.9, rate: 0 },
  { t: GULP_AT - 0.02, at: 0.9, rate: 0 }, { t: GULP_AT + 0.1, at: 0, rate: 0 }, { t: 11.2, at: 0, rate: 0 }, { t: 11.62, at: 1, rate: 0 }, { t: LOOP_S, at: 1, rate: 0 },
];

export function fishJaw(t: number): number {
  const base = curveAt(JAW, t).at;
  const heave = Math.max(0, ...HEAVES.map((h) => 0.22 * (ramp(t, h - 0.25, h - 0.05) - ramp(t, h + 0.02, h + 0.2))));
  const chew = 0.12 * Math.max(0, Math.sin(Math.PI * clamp01((t - GULP_AT - 0.3) / 0.3)));
  return clamp01(base + heave + chew);
}

/** The swelling of the meal: growing as it goes in, ballooning at the gulp, gone by the time the next one comes. */
export function lumpAt(t: number): number {
  if (t < GULP_AT) return 0.7 * ramp(t, 2.2, 4.6);
  const s = t - GULP_AT;
  return (1.12 + 0.18 * Math.exp(-6 * s) * Math.sin(16 * s)) * (1 - ramp(t, 7.4, 9.6));
}

/** The eye: up at the pelican on frame 1, ahead for the dive, squeezed at the heaves, up again under the next pelican. */
export const fishLook = (t: number): number => (t < 5 ? 1 - ramp(t, 0.6, 1.0) : ramp(t, 10.9, 11.2));
export const fishSqueeze = (t: number): number => (t > 1.6 && viperEyes(t) === 'squeeze' ? 1 : 0);

/** Tail beats: a whole number per loop. */
function sweep(t: number): number {
  const amp = 0.12 + 0.18 * window01(t, -1, 1.2, 0.4) + 0.2 * window01(t, 10.9, 13, 0.5) + 0.08 * window01(t, 1.6, 4.9, 0.3);
  return amp * Math.sin((2 * Math.PI * 24 * t) / LOOP_S);
}

export function fishAt(t: number): TrevallyPose {
  const snap = gulpSnap(t);
  return {
    x: curveAt(FX, t).at, y: curveAt(FY, t).at, k: fishK(t) * (1 + 0.03 * snap), tilt: curveAt(TILT, t).at + 0.04 * snap,
    jaw: fishJaw(t), sweep: sweep(t), look: fishLook(t), squeeze: fishSqueeze(t), lump: lumpAt(t),
  };
}

// ---------------------------------------------------------------- the score, the bar, the words

export const SCORE_TEXT = `+${scoreFor(PELICAN_SIZE, 1)}`;
export const MEAL_POINTS = growthPointsFor(PELICAN_SIZE);
/** The growth bar: a few points short of the next stage, past its mark with the pelican; hidden at the seam. */
export function growthBar(t: number): { readonly fill: number; readonly alpha: number } {
  const fill = lerp(POINTS_BEFORE, POINTS_BEFORE + MEAL_POINTS, ramp(t, GULP_AT, GULP_AT + 0.4)) / GOAL;
  return { fill, alpha: window01(t, 1.6, 8.6, 0.4) };
}

/** The captions: phrases, never on frame 1, all in y 270-1250. */
export const CAPTIONS: readonly Caption[] = [
  { text: 'pelicans swallow\nfish whole…', y: 380, size: 100, from: 1.7, to: 4.5 },
  { text: 'how did THAT fit', y: 390, size: 124, from: 5.0, to: 7.35 },
  { text: 'not so fun being\nthe snack, huh', y: 380, size: 100, from: 7.5, to: 9.55 },
  { text: 'instant karma', y: 390, size: 118, from: 9.7, to: 11.15 },
];

/** The pelican's "!", up from the moment it sees the fish and still up on frame 1. */
export const pelicanAlarm = fangAlarm;
