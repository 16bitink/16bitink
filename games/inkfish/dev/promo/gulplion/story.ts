import { bodyProportions } from '../../../src/art/fishArt';
import { FISH_RADIUS } from '../../../src/art/fish/kit';
import { growthPointsFor, scoreFor } from '../../../src/logic/sizing';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { fishAt, type View, type WorldFish } from '../gameplay/fish';
import { zoomLoopPath, type PathKey, type PathPoint } from '../gameplay/zoomPath';
import {
  BITE_AT, DESSERT_FROM, fangAlarm, GULP_AT, HEAVES, insertion, LOOP_S, pullAt, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, seam, viperJaw,
  shake as gapeShake, viperEyes as gapeEyes,
} from '../gape/story';
import { lipsOf } from '../gape/swimmer';
import { BAR_MARKS, GOAL, POINTS_BEFORE, SCALE, VIPER_LEN, VIPER_SIZE, viperLength } from '../slurp/story';
import type { LionLook } from './lion';

export type { View, WorldFish };
// The viper's side of it is #21's, beat for beat: the strike, three heaves, the last slurp, the gulp, the stage-up.
export {
  BAR_MARKS, BITE_AT, DESSERT_FROM, GOAL, GULP_AT, HEAVES, insertion, LOOP_S, POINTS_BEFORE, pullAt, SCALE, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, VIPER_LEN,
  VIPER_SIZE, viperJaw, viperLength,
};
export { seam } from '../gape/story';
export { biggerText, captionAlpha, gulpSnap, suction } from '../gape/story';
export { scoreText } from '../slurp/story';

/**
 * "How did that fit a whole lionfish": the viperfish of gape/ (#21) and
 * gulptuna/, whose ability is `gape` (logic/abilities.ts). The game's lionfish
 * has no ability of its own (its spines only name how it kills you), so the
 * viper can swallow it. The joke is the spines: they catch on the lips.
 *
 *   0     mid-lunge: the jaws round the lionfish's snout, its dorsal spines and both pectorals splayed wide round the lips, its "!", "fits or not?"
 *   0.3   water rushes in; 0.75 the bite, head first
 *   1.9   heave, 2.8 heave, 3.65 heave: the spines snag on the lips, "ow!", the viper winces; the fins fold a little more each time
 *   4.55  the last slurp: the fanned pectorals close like a fan and go in last
 *   4.9   GULP (41%): the belly balloons, the spines pressing out as little tent points through the stretched skin
 *   5.0   "how did THAT fit"; 5.6 "Bigger!", the camera pulls back after it; 6.35 one spine pokes out further, "ow!"
 *   8.3   the next lionfish hovers out of the dark, fins fanning; 9.0 "he brought a spikier friend"
 *   11.35 "!": it sees the teeth; 11.6 the viper strikes, which is frame 1.
 */

interface Pt {
  readonly x: number;
  readonly y: number;
}

// ---------------------------------------------------------------- sizes, as the game has them

/** The game's reef lionfish spawn at 30 to 46 (content/paid.ts): this is the biggest. */
export const LION_SIZE = 46;
export const LION_LEN = (LION_SIZE / FISH_RADIUS) * 2 * bodyProportions('lionfish').hl;
/** Drawn about the viper's own length, snout to tail fin, so the meal and its fins read as too big; the game's numbers (size, score, growth) stay true. */
export const DRAWN_LION_LEN = 0.95 * VIPER_LEN;
/** How it is squeezed in the jaws. */
const SQUEEZE = 0.8;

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

const BELLY_SIZE = 1.6;
export const TENTS_GONE = 8.3;

/** The lionfish in the belly: the swelling's size, centre and length, in body lengths. */
export function viperBelly(t: number): { readonly size: number; readonly at: number; readonly width: number } {
  const hinge = 0.3;
  if (t < GULP_AT) {
    const inside = Math.max(0, insertion(t) * DRAWN_LION_LEN * 0.8 - hinge * VIPER_LEN) / VIPER_LEN;
    return { size: Math.min(1, inside * 3.2), at: hinge + 0.05 + inside * 0.4, width: 0.2 + inside * 0.8 };
  }
  const s = t - GULP_AT;
  const pop = 1 + 0.16 * Math.exp(-6 * s) * Math.sin(16 * s);
  return { size: BELLY_SIZE * pop * (1 - ramp(t, 7.4, 9.6)), at: lerp(0.45, 0.52, ramp(t, GULP_AT, 6)), width: 0.7 };
}

/** One spine pokes out further after the gulp, and the viper says so. */
export const POKE_AT = 6.35;

/** How far the swallowed spines tent the belly's skin, 0 .. ~1.1: out with the gulp, nudging, gone as it goes down. */
export function tents(t: number): number {
  if (t < GULP_AT || t >= TENTS_GONE) return 0;
  return ramp(t, GULP_AT + 0.02, GULP_AT + 0.22) * (1 - ramp(t, 7.0, TENTS_GONE)) * (1 + 0.1 * Math.sin(2 * Math.PI * 2 * t));
}
/** The one spine's extra poke, 0 .. 1. */
export const poke = (t: number): number => (t < POKE_AT - 0.05 || t > POKE_AT + 0.5 ? 0 : Math.sin(Math.PI * clamp01((t - POKE_AT + 0.05) / 0.55)));

/** "ow!": at each heave as the spines snag on the lips, and at the poke. */
export const OW_AT = [...HEAVES.map((h) => h + 0.02), POKE_AT] as const;
export function owPop(t: number): { readonly at: number; readonly size: number; readonly alpha: number } | null {
  for (const at of OW_AT) {
    const s = t - at;
    if (s < 0 || s > 0.6) continue;
    const grow = s < 0.1 ? s / 0.1 : 1 + 0.15 * Math.max(0, 1 - (s - 0.1) / 0.08);
    return { at, size: Math.min(1.15, grow), alpha: 1 - ramp(s, 0.45, 0.6) };
  }
  return null;
}

export function viperEyes(t: number): 'squeeze' | 'happy' | null {
  if (t > POKE_AT - 0.02 && t < POKE_AT + 0.35) return 'squeeze';
  return gapeEyes(t);
}

export function shake(t: number): Pt {
  const g = gapeShake(t);
  const s = t - POKE_AT;
  if (s < 0 || s > 0.25) return g;
  const amp = 7 * (1 - s / 0.25) ** 2;
  return { x: g.x + amp * Math.sin(s * 130), y: g.y + amp * 0.7 * Math.cos(s * 150) };
}

// ---------------------------------------------------------------- the lionfish

/** Its snout's tip this far (of its length) inside the lips in frame 1: the jaws round the snout, the eye just outside. */
const IN_AT_START = 0.06;
const SNOUT_DX = 0.47 + ((0.5 - IN_AT_START) * DRAWN_LION_LEN) / VIPER_LEN;
const LION_REL = [
  { t: 0, dx: SNOUT_DX, dy: 0.09 },
  { t: 0.22, dx: SNOUT_DX + 0.02, dy: 0.09 },
  // Low enough that its raised spines stay clear of the caption above.
  { t: DESSERT_FROM, dx: 1.34, dy: 0.03 },
  { t: 9.8, dx: 1.25, dy: 0.08 },
  { t: 10.9, dx: 1.17, dy: 0.1 },
  { t: SPOT_AT, dx: 1.12, dy: 0.1 },
  { t: 11.75, dx: SNOUT_DX + 0.05, dy: 0.09 },
] as const;
const LION_KEYS: readonly PathKey[] = LION_REL.map((k) => {
  const p = viperPath(k.t);
  const len = VIPER_LEN * stageOf(k.t);
  return { t: k.t, x: p.x + k.dx * len, y: p.y + k.dy * len };
});
const lionPath = zoomLoopPath(LION_KEYS, LOOP_S, SCALE);

export const isDessert = (t: number): boolean => t >= DESSERT_FROM;

function freeLion(t: number): WorldFish {
  const f = fishAt('lionfish', lionPath(t), DRAWN_LION_LEN * stageOf(t), -1, 1.5, t);
  // It hovers: hardly any tilt from its drift.
  return { ...f, tilt: f.tilt * 0.3 };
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

/** The lionfish `d` of its length into the viper's mouth (past the start's snout), head first. */
function lionIn(t: number, d: number): WorldFish {
  const { mid, down: u } = viperMouth(t);
  const back = (0.5 - IN_AT_START - d) * DRAWN_LION_LEN;
  const wriggle = 0.05 * Math.sin(2 * Math.PI * 2.4 * t + 1) * (1 - d);
  return {
    shape: 'lionfish',
    x: mid.x - u.x * back,
    y: mid.y - u.y * back,
    length: DRAWN_LION_LEN,
    facing: -1,
    tilt: Math.atan2(-u.y, -u.x) + wriggle,
    beat: 0,
    effort: 1,
  };
}

export type LionState =
  | { readonly kind: 'gone' }
  | { readonly kind: 'swimming'; readonly fish: WorldFish; readonly squash: number }
  | { readonly kind: 'swallowed'; readonly fish: WorldFish; readonly squash: number };

export function lionAt(t: number): LionState {
  if (t >= GULP_AT && t < DESSERT_FROM) return { kind: 'gone' };
  if (t < SUCK_FROM || isDessert(t)) return { kind: 'swimming', fish: freeLion(t), squash: 1 };
  if (t < BITE_AT) {
    const e = ((t - SUCK_FROM) / (BITE_AT - SUCK_FROM)) ** 1.6;
    const from = freeLion(t);
    const to = lionIn(t, 0);
    return { kind: 'swallowed', fish: { ...to, x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), tilt: lerp(from.tilt, to.tilt, e) }, squash: lerp(1, SQUEEZE, e) };
  }
  return { kind: 'swallowed', fish: lionIn(t, insertion(t) * (1 - IN_AT_START)), squash: SQUEEZE };
}

/** The dorsal spines: splayed, snagging and folding back a little more at each heave, flat on the last slurp. */
export function spineFold(t: number): number {
  if (t >= GULP_AT || isDessert(t)) return t >= GULP_AT && !isDessert(t) ? 1 : 0;
  let f = 0.1 * ramp(t, SUCK_FROM, BITE_AT + 0.2);
  for (const h of HEAVES) f += 0.2 * ramp(t, h, h + 0.2) - 0.09 * window01(t, h - 0.12, h + 0.04, 0.06);
  return Math.max(0, f + (1 - 0.7) * ramp(t, SLURP_AT - 0.1, GULP_AT - 0.05));
}

/** The pectorals: fanned wide through the tussle, closing like a fan on the last slurp, in last. */
export function pecFold(t: number): number {
  if (t >= GULP_AT || isDessert(t)) return t >= GULP_AT && !isDessert(t) ? 1 : 0;
  let f = 0;
  for (const h of HEAVES) f += 0.08 * ramp(t, h, h + 0.25);
  return f + (1 - f) * ramp(t, SLURP_AT, GULP_AT - 0.03) ** 1.3;
}

/** The fins' look at time t (the eyes too). */
export function lionLook(t: number): LionLook {
  const inJaws = t > BITE_AT && t < GULP_AT;
  const thrash = inJaws ? 0.22 * Math.sin(2 * Math.PI * 3 * t) * ramp(t, BITE_AT, BITE_AT + 0.2) : 0;
  return {
    fold: spineFold(t),
    pec: pecFold(t),
    flutter: 2 * Math.PI * 0.75 * t,
    tail: 0.1 * Math.sin(2 * Math.PI * 1.5 * t) + thrash,
    wide: lionEyeWide(t),
    lipsX: lipsOnLion(t),
  };
}

/** Where the viper's lips cross the lionfish, in its local units (snout +200, LEN 400), while it's in the jaws. */
export function lipsOnLion(t: number): number {
  if (isDessert(t) || t >= GULP_AT) return Infinity;
  const d = t < BITE_AT ? 0 : insertion(t) * (1 - IN_AT_START);
  return 200 - (IN_AT_START + d) * 400;
}

/** Its eyes go wide as it sees the teeth, and stay wide until it's swallowed. */
export function lionEyeWide(t: number): number {
  const u = seam(t);
  return u < 0 ? ramp(u, SPOT_AT - LOOP_S, SPOT_AT - LOOP_S + 0.1) : t < GULP_AT ? 1 : 0;
}

/** Out of the dark: 1 hidden .. 0 in plain view. */
export const lionMurk = (t: number): number => (isDessert(t) ? 1 - ramp(t, 8.6, 10.2) : 0);

export const lionAlarm = fangAlarm;

// ---------------------------------------------------------------- the camera

export const BASE_ZOOM = 600 / VIPER_LEN;

const LEAD: readonly Key[] = [
  { t: 0, at: 0.74, rate: 0 },
  { t: 1.5, at: 0.6 },
  { t: 4.6, at: 0.45 },
  { t: 5.8, at: 0.1 },
  { t: 6.5, at: 0.02 },
  { t: 8.2, at: 0.4 },
  { t: 9.6, at: 0.72 },
  { t: 10.6, at: 0.76 },
  { t: LOOP_S, at: 0.74, rate: 0 },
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
  return { x: x + lead, y: y + 0.05 * VIPER_LEN * SCALE ** pull, zoom: BASE_ZOOM * SCALE ** -pull };
}

// ---------------------------------------------------------------- the score and the bar

export const SCORE_TEXT = `+${scoreFor(LION_SIZE, 1)}`;
export const MEAL_POINTS = growthPointsFor(LION_SIZE);

export function growthBar(t: number): { readonly fill: number; readonly alpha: number } {
  const fill = lerp(POINTS_BEFORE, POINTS_BEFORE + MEAL_POINTS, ramp(t, GULP_AT, GULP_AT + 0.4)) / GOAL;
  return { fill, alpha: window01(t, 0.45, 8.6, 0.4) };
}
