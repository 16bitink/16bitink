import { bodyProportions } from '../../../src/art/fishArt';
import { FISH_RADIUS } from '../../../src/art/fish/kit';
import { growthPointsFor, scoreFor } from '../../../src/logic/sizing';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { fishAt, type View, type WorldFish } from '../gameplay/fish';
import { zoomLoopPath, type PathKey, type PathPoint } from '../gameplay/zoomPath';
import {
  BITE_AT, DESSERT_FROM, fangAlarm, GULP_AT, HEAVES, insertion, LOOP_S, pullAt, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, seam, viperJaw,
} from '../gape/story';
import { BAR_MARKS, GOAL, POINTS_BEFORE, SCALE, VIPER_LEN, VIPER_SIZE, viperLength } from '../slurp/story';
import type { BoxLook } from './box';
import { lipsOf } from './swimmer';

export type { View, WorldFish };
// The viper's side of it is #21's, beat for beat: the strike, three heaves, the last slurp, the gulp, the stage-up.
export {
  BAR_MARKS, BITE_AT, DESSERT_FROM, GOAL, GULP_AT, HEAVES, insertion, LOOP_S, POINTS_BEFORE, pullAt, SCALE, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, VIPER_LEN,
  VIPER_SIZE, viperJaw, viperLength,
};
export { seam } from '../gape/story';
export { biggerText, captionAlpha, gulpSnap, shake, suction, viperEyes } from '../gape/story';
export { scoreText } from '../slurp/story';

/**
 * "How did that fit a whole boxfish": the viperfish of gape/ (#21), gulptuna/
 * and gulplion/, whose ability is `gape` (logic/abilities.ts). The game's
 * boxfish ("A swimming box with a tiny tail", no ability of its own) is prey
 * to it. The joke is the shape: it's a BOX, rigid, with hard corners. The
 * jaws square off round it (straight, parallel lips), its corners bonk on the
 * lips at every heave and it doesn't give an inch; it goes down as a square
 * lump in the throat and sits in the belly as a box-shaped bulge.
 *
 *   0     mid-lunge: the squared jaws round the box's snout, its eye and spots beside the lips, its "!", "fits or not?"
 *   0.3   water rushes in; 0.75 the bite, snout first
 *   1.65  "it’s literally a BOX…"
 *   1.9   heave, 2.8 heave, 3.65 heave: the corners bonk on the lips (impact lines), the viper winces; the box stays square, fins buzzing
 *   4.55  the last slurp: the tail fan goes in last
 *   4.9   GULP (41%): a square, box-shaped lump in the belly, flat sides, hard corners
 *   5.0   "how did THAT fit"; 5.6 "Bigger!", the camera pulls back after it
 *   8.3   the next boxfish buzzes out of the dark; 9.0 "your package\nhas arrived"
 *   11.35 "!": it sees the teeth; 11.6 the viper strikes, which is frame 1.
 */

interface Pt {
  readonly x: number;
  readonly y: number;
}

// ---------------------------------------------------------------- sizes, as the game has them

/** The reef chapter spawns boxfish at 24 to 36 (content/paid.ts): this is the biggest. */
export const BOX_SIZE = 36;
export const BOX_LEN = (BOX_SIZE / FISH_RADIUS) * 2 * bodyProportions('boxfish').hl;
/** Drawn as deep as the viper's widest gape, so the box only just fits; the game's numbers (size, score, growth) stay true. */
export const DRAWN_BOX_LEN = 0.72 * VIPER_LEN;

/** How square the viper's open jaws are round the box (swimmer.ts `square`). */
export const SQUARE_JAW = 0.85;

const stageOf = (t: number): number => (t >= SPURT ? SCALE : 1);

// ---------------------------------------------------------------- the viper (gulptuna/'s path)

const V = VIPER_LEN;
const X0 = (1.5 * V) / (SCALE - 1);
const VIPER_KEYS: readonly PathKey[] = [
  { t: 0, x: X0, y: 0, vx: 1.55 * V, vy: -0.12 * V },
  { t: 0.55, x: X0 + 0.5 * V, y: -0.04 * V, vx: 0.35 * V, vy: 0 },
  { t: 1.2, x: X0 + 0.6 * V, y: -0.02 * V },
  { t: 2.4, x: X0 + 0.56 * V, y: 0.03 * V },
  { t: 3.6, x: X0 + 0.64 * V, y: 0.0 },
  { t: GULP_AT, x: X0 + 0.78 * V, y: -0.04 * V, vx: 0.2 * V, vy: 0 },
  { t: 6.4, x: X0 + 0.95 * V, y: 0.02 * V },
  { t: 8.4, x: X0 + 1.12 * V, y: 0.05 * V },
  { t: 10.2, x: X0 + 1.2 * V, y: 0.02 * V, vx: 0, vy: 0 },
  { t: STRIKE_AT, x: X0 + 1.16 * V, y: 0.0, vx: 0, vy: 0 },
];
const viperPath = zoomLoopPath(VIPER_KEYS, LOOP_S, SCALE);

function unwrapped(path: (t: number) => PathPoint, t: number): PathPoint {
  let k = Math.floor(t / LOOP_S);
  if (t - k * LOOP_S >= LOOP_S) k += 1;
  const p = path(Math.max(0, t - k * LOOP_S));
  const s = SCALE ** k;
  return { x: p.x * s, y: p.y * s, vx: p.vx * s, vy: p.vy * s };
}

export function viperFish(t: number): WorldFish {
  return fishAt('viperfish', viperPath(t), viperLength(t), 1, 2, t);
}

/** The box in the belly: about as deep as the box, flat-sided. */
const BELLY_SIZE = 1.15;
const BELLY_WIDTH = 0.46;

export interface Belly {
  readonly size: number;
  readonly at: number;
  readonly width: number;
  /** 1: flat sides and hard shoulders, a box-shaped lump. */
  readonly box: number;
}

/** The boxfish in the throat, then the belly: a square lump, sliding down, staying square as it's digested. */
export function viperBelly(t: number): Belly {
  const hinge = 0.3;
  if (t < GULP_AT) {
    const inside = Math.max(0, insertion(t) * DRAWN_BOX_LEN - 0.25 * VIPER_LEN) / VIPER_LEN;
    return { size: Math.min(0.8, inside * 3.2), at: hinge + 0.05 + inside * 0.4, width: 0.16 + inside * 0.8, box: 1 };
  }
  const s = t - GULP_AT;
  const pop = 1 + 0.12 * Math.exp(-6 * s) * Math.sin(16 * s);
  return { size: BELLY_SIZE * pop * (1 - ramp(t, 7.4, 9.6)), at: lerp(0.45, 0.5, ramp(t, GULP_AT, 6)), width: BELLY_WIDTH, box: 1 };
}

/** The bonk: the box's corners hit the lips at each heave; the impact lines and the clonk land here. */
export const BONK_AT = HEAVES.map((h) => h + 0.02);
export function bonk(t: number): number {
  for (const at of BONK_AT) {
    const u = (t - at + 0.04) / 0.32;
    if (u >= 0 && u <= 1) return u;
  }
  return -1;
}

// ---------------------------------------------------------------- the boxfish

/** Its snout this far (of its length) inside the lips in frame 1: the jaws round the front of the box, the eye just outside. */
const IN_AT_START = 0.05;
const SNOUT_DX = 0.47 + ((0.5 - IN_AT_START) * DRAWN_BOX_LEN) / VIPER_LEN;
const BOX_REL = [
  { t: 0, dx: SNOUT_DX, dy: 0.1 },
  { t: 0.22, dx: SNOUT_DX + 0.02, dy: 0.1 },
  { t: DESSERT_FROM, dx: 1.28, dy: 0.05 },
  { t: 9.8, dx: 1.15, dy: 0.09 },
  { t: 10.9, dx: 1.06, dy: 0.1 },
  { t: SPOT_AT, dx: 1.02, dy: 0.1 },
  { t: 11.75, dx: SNOUT_DX + 0.05, dy: 0.1 },
] as const;
const BOX_KEYS: readonly PathKey[] = BOX_REL.map((k) => {
  const p = viperPath(k.t);
  const len = VIPER_LEN * stageOf(k.t);
  return { t: k.t, x: p.x + k.dx * len, y: p.y + k.dy * len };
});
const boxPath = zoomLoopPath(BOX_KEYS, LOOP_S, SCALE);

export const isDessert = (t: number): boolean => t >= DESSERT_FROM;

function freeBox(t: number): WorldFish {
  const f = fishAt('boxfish', boxPath(t), DRAWN_BOX_LEN * stageOf(t), -1, 1.5, t);
  // It hovers, level: a box doesn't bank.
  return { ...f, tilt: f.tilt * 0.25 };
}

function viperMouth(t: number): { readonly mid: Pt; readonly down: Pt } {
  const v = viperFish(t);
  const lips = lipsOf('viperfish', viperJaw(t));
  const k = v.length / (2 * bodyProportions('viperfish').hl);
  const at = (tex: Pt): Pt => {
    const lx = (tex.x - 128) * k;
    const ly = (tex.y - 128) * k;
    const c = Math.cos(-v.tilt);
    const s = Math.sin(-v.tilt);
    return { x: v.x + v.facing * (lx * c - ly * s), y: v.y + lx * s + ly * c };
  };
  const mid = at(lips.mid);
  const hinge = at(lips.hinge);
  const d = Math.hypot(hinge.x - mid.x, hinge.y - mid.y);
  return { mid, down: { x: (hinge.x - mid.x) / d, y: (hinge.y - mid.y) / d } };
}

/** The boxfish `d` of its length into the viper's mouth (past the start's snout), snout first. It doesn't wriggle: it's rigid; it rattles. */
function boxIn(t: number, d: number): WorldFish {
  const { mid, down: u } = viperMouth(t);
  const back = (0.5 - IN_AT_START - d) * DRAWN_BOX_LEN;
  const rattle = 0.025 * Math.sin(2 * Math.PI * 4 * t) * (1 - d);
  return {
    shape: 'boxfish',
    x: mid.x - u.x * back,
    y: mid.y - u.y * back,
    length: DRAWN_BOX_LEN,
    facing: -1,
    tilt: Math.atan2(-u.y, -u.x) + rattle,
    beat: 0,
    effort: 1,
  };
}

export type BoxState =
  | { readonly kind: 'gone' }
  | { readonly kind: 'swimming'; readonly fish: WorldFish }
  | { readonly kind: 'swallowed'; readonly fish: WorldFish };

export function boxAt(t: number): BoxState {
  if (t >= GULP_AT && t < DESSERT_FROM) return { kind: 'gone' };
  if (t < SUCK_FROM || isDessert(t)) return { kind: 'swimming', fish: freeBox(t) };
  if (t < BITE_AT) {
    const e = ((t - SUCK_FROM) / (BITE_AT - SUCK_FROM)) ** 1.6;
    const from = freeBox(t);
    const to = boxIn(t, 0);
    return { kind: 'swallowed', fish: { ...to, x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), tilt: lerp(from.tilt, to.tilt, e) } };
  }
  return { kind: 'swallowed', fish: boxIn(t, insertion(t) * (1 - IN_AT_START)) };
}

/** Its eyes go wide as it sees the teeth, and stay wide until it's swallowed. */
export function boxEyeWide(t: number): number {
  const u = seam(t);
  return u < 0 ? ramp(u, SPOT_AT - LOOP_S, SPOT_AT - LOOP_S + 0.1) : t < GULP_AT ? 1 : 0;
}

/** The fins buzz at 6 a second (72 round the loop), harder in the jaws; the tail wags, thrashing in the jaws. */
export function boxLook(t: number): BoxLook {
  const inJaws = t > BITE_AT && t < GULP_AT;
  const caught = clamp01(window01(t, SUCK_FROM, GULP_AT, 0.2) + window01(seam(t), -0.3, 0.4, 0.1));
  const thrash = inJaws ? 0.24 * Math.sin(2 * Math.PI * 3 * t) * ramp(t, BITE_AT, BITE_AT + 0.2) : 0;
  return {
    buzz: 2 * Math.PI * 6 * t,
    frantic: caught,
    tail: 0.12 * Math.sin(2 * Math.PI * 1.5 * t) + thrash,
    wide: boxEyeWide(t),
  };
}

/** Out of the dark: 1 hidden .. 0 in plain view. */
export const boxMurk = (t: number): number => (isDessert(t) ? 1 - ramp(t, 8.6, 10.2) : 0);

export const boxAlarm = fangAlarm;

// ---------------------------------------------------------------- the camera

export const BASE_ZOOM = 690 / VIPER_LEN;

const LEAD: readonly Key[] = [
  { t: 0, at: 0.7, rate: 0 },
  { t: 1.5, at: 0.52 },
  { t: 4.6, at: 0.42 },
  { t: 5.8, at: 0.1 },
  { t: 6.5, at: 0.02 },
  { t: 8.2, at: 0.36 },
  { t: 9.6, at: 0.7 },
  { t: 10.6, at: 0.72 },
  { t: LOOP_S, at: 0.7, rate: 0 },
];

export function viewAt(t: number): View {
  const pull = pullAt(t);
  const n = 10;
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const p = unwrapped(viperPath, t - (0.5 * i) / (n - 1));
    x += p.x / n;
    y += p.y / n;
  }
  const lead = curveAt(LEAD, t).at * VIPER_LEN * SCALE ** pull;
  return { x: x + lead, y: y + 0.07 * VIPER_LEN * SCALE ** pull, zoom: BASE_ZOOM * SCALE ** -pull };
}

// ---------------------------------------------------------------- the score and the bar

export const SCORE_TEXT = `+${scoreFor(BOX_SIZE, 1)}`;
export const MEAL_POINTS = growthPointsFor(BOX_SIZE);

export function growthBar(t: number): { readonly fill: number; readonly alpha: number } {
  const fill = lerp(POINTS_BEFORE, POINTS_BEFORE + MEAL_POINTS, ramp(t, GULP_AT, GULP_AT + 0.4)) / GOAL;
  return { fill, alpha: window01(t, 0.45, 8.6, 0.4) };
}
