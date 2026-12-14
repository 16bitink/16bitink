import { bodyProportions } from '../../../src/art/fishArt';
import { FISH_RADIUS } from '../../../src/art/fish/kit';
import { growthPointsFor, scoreFor } from '../../../src/logic/sizing';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { fishAt, type View, type WorldFish } from '../gameplay/fish';
import { zoomLoopPath, type PathKey, type PathPoint } from '../gameplay/zoomPath';
import {
  BITE_AT, DESSERT_FROM, fangAlarm, GULP_AT, HEAVES, insertion, LOOP_S, pullAt, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, seam, viperJaw, type Caption,
  type SoundCue,
} from '../gape/story';
import { lipsOf } from '../gape/swimmer';
import { VIPER_REST } from '../gape/viperMouth';
import { BAR_MARKS, GOAL, POINTS_BEFORE, SCALE, VIPER_LEN, VIPER_SIZE, viperLength } from '../slurp/story';

export type { Caption, SoundCue, View, WorldFish };
// The viper's side of it is #21's, beat for beat: the strike, three heaves, the last slurp, the gulp, the stage-up.
export {
  BAR_MARKS, BITE_AT, DESSERT_FROM, GOAL, GULP_AT, HEAVES, insertion, LOOP_S, POINTS_BEFORE, pullAt, SCALE, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, VIPER_LEN,
  VIPER_SIZE, viperJaw, viperLength,
};
export { seam } from '../gape/story';
export { biggerText, captionAlpha, gulpSnap, shake, suction, viperEyes } from '../gape/story';
export { scoreText } from '../slurp/story';

/**
 * "How did that fit a whole coelacanth": the viperfish of gape/ (#21),
 * gulptuna/ and gulpboxfish/, whose ability is `gape` (logic/abilities.ts:
 * canSwallow lets it eat a 'peer'). The game's coelacanth (chapter 7, the
 * twilight zone: its levels spawn them at 48 to 84 from the eighth level on,
 * content/paid.ts) is a peer of the 51 viper at 56. Drawn as coelacanth/ draws it, the
 * channel's own painted coelacanth: deep steel blue with white blotches,
 * armoured scales, four fleshy lobed fins that paddle in diagonal pairs like
 * legs, and the three-lobed tail. Its mouth stays shut throughout.
 *
 * The joke: a "living fossil" that outlived the dinosaurs… until now. It
 * goes in head first; at every heave its lobed fins kick like little legs
 * against the lips; it goes down tail last, the little middle lobe last of
 * all; after the gulp its fins still paddle, bumping the belly from inside.
 *
 *   0     mid-lunge: the jaws round its snout, its eye and its whole blotched body beside the lips, "!"
 *   0     "survived the dinosaurs…" (up over the loop point)
 *   0.75  the bite, head first; 1.9 heave, 2.8 heave, 3.65 heave: its fins kick like legs at each one
 *   2.55  "…not this guy"
 *   4.55  the last slurp: the three-lobed tail goes in last, the little middle lobe a beat late
 *   4.9   GULP (41%): a big round belly; its fins kick it from inside (two little bumps)
 *   5.0   "how did THAT fit"; 5.6 "Bigger!", the camera pulls back after it
 *   8.3   the next coelacanth paddles out of the dark; 9.0 "wait… weren't they\nextinct?!"
 *   11.35 "!": it sees the teeth; 11.6 the viper strikes, which is frame 1.
 */

interface Pt {
  readonly x: number;
  readonly y: number;
}

// ---------------------------------------------------------------- sizes, as the game has them

/** A coelacanth as chapter 7 spawns them (content/paid.ts: 56 .. 74 in the recipe, 48 .. 84 in the built levels), a peer of the 51 viper; the second is a stage bigger. */
export const COEL_SIZE = 56;
/** How long the game draws it, nose to tail stalk (its sprite scales by size / FISH_RADIUS). */
export const COEL_LEN = (COEL_SIZE / FISH_RADIUS) * 2 * bodyProportions('coelacanth').hl;
/** The painted coelacanth's nose to tail stalk, as a share of its nose to tail tip (coelacanth/shape.ts: nose +482, stalk -442, tail tip -520). */
const STALK_SHARE = 924 / 1002;
/** Drawn nose to tail tip, a little longer than the game's (so it is plainly as long as the viper); its numbers (size, score, growth) stay true. */
export const DRAWN_COEL_LEN = (1.08 * COEL_LEN) / STALK_SHARE;
/** The nose, ahead of the drawing's middle, as a share of its length (coelacanth/shape.ts). */
export const NOSE_SHARE = 0.482;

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

/** A loop path followed past the loop's ends, scaled as the camera's zoom repeats. */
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

/** How much the swelling deepens the body at its fullest: a whole, deep-bodied coelacanth in there. */
const BELLY_SIZE = 1.9;

/** The coelacanth in the belly: the swelling's size, centre and length, in body lengths. Round, deep and long, as a coelacanth is. */
export function viperBelly(t: number): { readonly size: number; readonly at: number; readonly width: number } {
  const hinge = 0.3;
  if (t < GULP_AT) {
    const inside = Math.max(0, insertion(t) * DRAWN_COEL_LEN - hinge * VIPER_LEN) / VIPER_LEN;
    return { size: Math.min(1.05, inside * 3.2), at: hinge + 0.05 + inside * 0.4, width: 0.2 + inside * 0.8 };
  }
  // The gulp lands: the belly balloons (overshooting), then shrinks as it's digested and the viper grows.
  const s = t - GULP_AT;
  const pop = 1 + 0.16 * Math.exp(-6 * s) * Math.sin(16 * s);
  return { size: BELLY_SIZE * pop * (1 - ramp(t, 7.4, 9.6)), at: lerp(0.47, 0.54, ramp(t, GULP_AT, 6)), width: 0.76 };
}

/** Its fins still paddling in there: two little bumps (a pectoral and a pelvic, in turn) pushing the belly's underside out, 0 .. 1 each. */
export const KICK_FROM = GULP_AT + 0.35;
export const KICK_TO = 7.3;
/** Kicks a second, alternating: the pectoral bump on the even half-strokes, the pelvic one on the odd. */
const KICK_HZ = 1.5;
export function bellyKicks(t: number): readonly [number, number] {
  if (t < KICK_FROM || t >= KICK_TO) return [0, 0];
  const on = ramp(t, KICK_FROM, KICK_FROM + 0.15) * (1 - ramp(t, 6.6, KICK_TO));
  const ph = 2 * Math.PI * KICK_HZ * (t - KICK_FROM);
  const beat = (u: number): number => Math.max(0, Math.sin(u)) ** 1.5;
  return [on * beat(ph), on * beat(ph + Math.PI)];
}

// ---------------------------------------------------------------- the coelacanth

/** Its snout this far (of its length) inside the lips in frame 1: the jaws round its snout, its eye just outside. */
export const IN_AT_START = 0.1;
/** Where it swims while free, relative to the viper, in the viper's length at the time: its snout in the jaws, then out in the dark, then back at you. */
const SNOUT_DX = 0.47 + ((NOSE_SHARE - IN_AT_START) * DRAWN_COEL_LEN) / VIPER_LEN;
const COEL_REL = [
  { t: 0, dx: SNOUT_DX, dy: 0.08 },
  { t: 0.22, dx: SNOUT_DX + 0.02, dy: 0.08 },
  { t: DESSERT_FROM, dx: 1.5, dy: 0.06 },
  { t: 9.8, dx: 1.32, dy: 0.08 },
  { t: 10.9, dx: 1.22, dy: 0.09 },
  { t: SPOT_AT, dx: 1.18, dy: 0.09 },
  { t: 11.75, dx: SNOUT_DX + 0.05, dy: 0.08 },
] as const;
const COEL_KEYS: readonly PathKey[] = COEL_REL.map((k) => {
  const p = viperPath(k.t);
  const len = VIPER_LEN * stageOf(k.t);
  return { t: k.t, x: p.x + k.dx * len, y: p.y + k.dy * len };
});
const coelPath = zoomLoopPath(COEL_KEYS, LOOP_S, SCALE);

export const isDessert = (t: number): boolean => t >= DESSERT_FROM;

function freeCoel(t: number): WorldFish {
  const f = fishAt('coelacanth', coelPath(t), DRAWN_COEL_LEN * stageOf(t), -1, 1, t);
  // A slow, level cruiser: it barely banks.
  return { ...f, tilt: f.tilt * 0.4 };
}

/** A point of the viper's drawing (texture px, facing right) in the world: its head, which doesn't bend. */
function onViper(v: WorldFish, tex: Pt): Pt {
  const k = v.length / (2 * bodyProportions('viperfish').hl);
  const lx = (tex.x - 128) * k;
  const ly = (tex.y - 128) * k;
  const c = Math.cos(-v.tilt);
  const s = Math.sin(-v.tilt);
  return { x: v.x + v.facing * (lx * c - ly * s), y: v.y + lx * s + ly * c };
}

/** The viper's mouth: the middle of the lips, and the way down its throat. */
function viperMouth(t: number): { readonly mid: Pt; readonly down: Pt } {
  const v = viperFish(t);
  const lips = lipsOf('viperfish', viperJaw(t), VIPER_REST);
  const mid = onViper(v, lips.mid);
  const hinge = onViper(v, lips.hinge);
  const d = Math.hypot(hinge.x - mid.x, hinge.y - mid.y);
  return { mid, down: { x: (hinge.x - mid.x) / d, y: (hinge.y - mid.y) / d } };
}

/** The tail's last flick: the little middle lobe goes in a beat late, as the last slurp pulls it past the lips. */
export function tailFlick(t: number): number {
  const s = t - (SLURP_AT + 0.14);
  return s > 0 && s < 0.2 ? Math.sin((Math.PI * s) / 0.2) : 0;
}

/** The coelacanth `d` of its length into the viper's mouth (past the start's snout), head first, its tail swinging. */
function coelIn(t: number, d: number): WorldFish {
  const { mid, down: u } = viperMouth(t);
  const back = (NOSE_SHARE - IN_AT_START - d) * DRAWN_COEL_LEN;
  const thrash = 0.05 * Math.sin(2 * Math.PI * 3 * t + 1) * (1 - d);
  return {
    shape: 'coelacanth',
    x: mid.x - u.x * back,
    y: mid.y - u.y * back,
    length: DRAWN_COEL_LEN,
    facing: -1,
    tilt: Math.atan2(-u.y, -u.x) + thrash,
    beat: 2 * Math.PI * t,
    effort: 1,
  };
}

export type CoelState =
  | { readonly kind: 'gone' }
  | { readonly kind: 'swimming'; readonly fish: WorldFish }
  | { readonly kind: 'swallowed'; readonly fish: WorldFish };

export function coelAt(t: number): CoelState {
  if (t >= GULP_AT && t < DESSERT_FROM) return { kind: 'gone' };
  if (t < SUCK_FROM || isDessert(t)) return { kind: 'swimming', fish: freeCoel(t) };
  if (t < BITE_AT) {
    // Dragged from where it was to the lips.
    const e = ((t - SUCK_FROM) / (BITE_AT - SUCK_FROM)) ** 1.6;
    const from = freeCoel(t);
    const to = coelIn(t, 0);
    return { kind: 'swallowed', fish: { ...to, x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), tilt: lerp(from.tilt, to.tilt, e) } };
  }
  return { kind: 'swallowed', fish: coelIn(t, insertion(t) * (1 - IN_AT_START)) };
}

/** How the coelacanth is squeezed in the jaws: a touch shallower than free, deep as the gape is wide. */
export const SQUEEZE = 0.88;
export function coelSquash(t: number): number {
  const a = coelAt(t);
  if (a.kind !== 'swallowed') return 1;
  return t < BITE_AT ? lerp(1, SQUEEZE, ramp(t, SUCK_FROM, BITE_AT)) : SQUEEZE;
}

// ---------------------------------------------------------------- its fins: paddling like legs

/** Caught: 0 swimming free .. 1 in the jaws (and in frame 1, as the jaws close on it). */
export function caught(t: number): number {
  return clamp01(window01(t, SUCK_FROM, GULP_AT, 0.2) + window01(seam(t), -0.3, 0.4, 0.1));
}

/** The kick at each heave: 0 .. 1, a sharp push of all four lobes against the lips. */
export function heaveKick(t: number): number {
  for (const h of HEAVES) {
    const u = (t - h + 0.05) / 0.4;
    if (u >= 0 && u <= 1) return Math.sin(Math.PI * u) ** 0.7;
  }
  return 0;
}

export interface Paddle {
  /** The stroke's phase (radians) and how hard (coelacanth/fish.ts: 0 still .. 1 cruising, more is frantic). */
  readonly phase: number;
  readonly effort: number;
  /** The body bent tail-up (+) or tail-down (-). */
  readonly bend: number;
}

/**
 * The lobed fins: an unhurried stroke a second while it swims (12 round the
 * loop, so they're where they were at the seam); in the jaws they flail
 * three times a second, harder, and kick together at each heave.
 */
export function paddleAt(t: number): Paddle {
  const c = caught(t);
  const kick = heaveKick(t);
  const flail = 2 * Math.PI * 3 * t;
  const phase = 2 * Math.PI * t + c * 1.3 * Math.sin(flail) + kick * 1.6;
  const effort = 0.75 + 0.75 * c + 0.6 * kick;
  const bend = c * (0.07 * Math.sin(flail + 0.8) + 0.12 * tailFlick(t)) + (1 - c) * 0.02 * Math.sin(2 * Math.PI * t);
  return { phase, effort, bend };
}

/** Out of the dark: 1 hidden .. 0 in plain view. */
export const coelMurk = (t: number): number => (isDessert(t) ? 1 - ramp(t, 8.6, 10.2) : 0);

/** Its eyes catching the viper's lights as it comes out of the dark, 0 .. 1. */
export const coelEyeGlow = (t: number): number => (isDessert(t) ? 0.6 * window01(t, 8.5, 10.4, 0.5) : 0);

export const coelAlarm = fangAlarm;

// ---------------------------------------------------------------- the camera

/** Screen px per world px before the camera pulls back: the viper about 640 px long, its head and the whole coelacanth across the width. */
export const BASE_ZOOM = 640 / VIPER_LEN;

const LEAD: readonly Key[] = [
  { t: 0, at: 0.84, rate: 0 },
  { t: 1.5, at: 0.66 },
  { t: 4.6, at: 0.42 },
  { t: 5.8, at: 0.1 },
  { t: 6.5, at: 0.02 },
  { t: 8.2, at: 0.36 },
  { t: 9.6, at: 0.8 },
  { t: 10.6, at: 0.86 },
  { t: LOOP_S, at: 0.84, rate: 0 },
];

export function viewAt(t: number): View {
  const pull = pullAt(t);
  // The camera trails the viper by a beat (an average over the last half second), so the strike moves on screen.
  const n = 10;
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const p = unwrapped(viperPath, t - (0.5 * i) / (n - 1));
    x += p.x / n;
    y += p.y / n;
  }
  const lead = curveAt(LEAD, t).at * VIPER_LEN * SCALE ** pull;
  return { x: x + lead, y: y + 0.08 * VIPER_LEN * SCALE ** pull, zoom: BASE_ZOOM * SCALE ** -pull };
}

// ---------------------------------------------------------------- the score and the bar

/** The score for the meal, as the game counts it (logic/sizing.ts scoreFor). */
export const SCORE_TEXT = `+${scoreFor(COEL_SIZE, 1)}`;
/** The growth points it is worth, as the game counts them. */
export const MEAL_POINTS = growthPointsFor(COEL_SIZE);

/** The growth bar: a few points short of the last stage, past its mark with the coelacanth; hidden at the seam. */
export function growthBar(t: number): { readonly fill: number; readonly alpha: number } {
  const fill = lerp(POINTS_BEFORE, POINTS_BEFORE + MEAL_POINTS, ramp(t, GULP_AT, GULP_AT + 0.4)) / GOAL;
  return { fill, alpha: window01(t, 0.45, 8.6, 0.4) };
}
