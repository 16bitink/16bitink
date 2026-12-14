import { bodyProportions } from '../../../src/art/fishArt';
import { FISH_RADIUS } from '../../../src/art/fish/kit';
import { growthPointsFor, scoreFor } from '../../../src/logic/sizing';
import { clamp01, curveAt, lerp, ramp, type Key, window01 } from '../short';
import { fishAt, type View, type WorldFish } from '../gameplay/fish';
import { zoomLoopPath, type PathKey, type PathPoint } from '../gameplay/zoomPath';
import {
  BITE_AT, DESSERT_FROM, fangAlarm, GULP_AT, HEAVES, LOOP_S, pullAt, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, seam, viperJaw as gapeJaw,
} from '../gape/story';
import { lipsOf } from '../gape/swimmer';
import { VIPER_REST } from '../gape/viperMouth';
import { BAR_MARKS, GOAL, POINTS_BEFORE, SCALE, VIPER_LEN, VIPER_SIZE, viperLength } from '../slurp/story';

export type { View, WorldFish };
// The viper's side of it is #21's, beat for beat: the strike, three heaves, the last slurp, the gulp, the stage-up.
export { BAR_MARKS, BITE_AT, DESSERT_FROM, GOAL, GULP_AT, HEAVES, LOOP_S, POINTS_BEFORE, pullAt, SCALE, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, SUCK_FROM, VIPER_LEN, VIPER_SIZE, viperLength };
export { seam } from '../gape/story';
export { biggerText, captionAlpha, gulpSnap, shake, suction, viperEyes } from '../gape/story';
export { scoreText } from '../slurp/story';

/**
 * "How did that fit a whole parrotfish": the viperfish of gape/ (#21),
 * gulptuna/, gulplion/ and gulpboxfish/, whose ability is `gape`
 * (logic/abilities.ts: it can swallow a 'peer'). The game's parrotfish
 * ("Beaked, and it crunches coral", levels/species.ts) is a peer of the 51
 * viper. The joke is the beak: parrotfish bite chunks off coral with fused
 * teeth and poop it out as white sand. In the jaws it bites back: at the
 * first heave its beak crunches down on the viper's lip (impact lines, a
 * crunch), the viper winces and it doesn't budge; then two heaves and the
 * slurp take it. The next one comes out of the dark trailing a puff of
 * white sand ("who makes the beach now?").
 *
 *   0     mid-lunge: the jaws round the parrotfish's beak and brow, its eye and big pink-edged scales outside, its "!"
 *   0.3   water rushes in; 0.75 the bite, beak first
 *   1.65  "it chews CORAL for fun…"
 *   1.92  heave 1: the beak CRUNCHES on the viper's lip (impact lines), it holds on, the viper winces
 *   2.8   heave, 3.65 heave: in it goes, tail thrashing
 *   4.55  the last slurp: the tail fin goes in last
 *   4.9   GULP (41%): a round lump in the belly
 *   5.0   "how did THAT fit"; 5.6 "Bigger!", the camera pulls back after it
 *   8.3   the next parrotfish swims out of the dark, a puff of white sand behind it; 8.9 "who makes the\nbeach now?"
 *   11.35 "!": it sees the teeth; 11.6 the viper strikes, which is frame 1.
 */

interface Pt {
  readonly x: number;
  readonly y: number;
}

// ---------------------------------------------------------------- sizes, as the game has them

/** The reef chapter spawns parrotfish at 32 to 46 (content/paid.ts): this is the biggest, a peer of the 51 viper. */
export const PARROT_SIZE = 46;
export const PARROT_LEN = (PARROT_SIZE / FISH_RADIUS) * 2 * bodyProportions('parrotfish').hl;
/** Drawn as long as the viper's head and gape can just take; the game's numbers (size, score, growth) stay true. */
export const DRAWN_PARROT_LEN = 0.78 * VIPER_LEN;
/** Squeezed to the gape's height in the jaws. */
export const SQUEEZE = 1.0;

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

// ---------------------------------------------------------------- the bite back, and how far in it is

/** The parrotfish's beak bites the viper's lip at the first heave: the crunch lands here. */
export const BEAK_BITE_AT = HEAVES[0] + 0.02;

/** The beak's crunch: 0 .. 1 over the impact lines' life, -1 outside it. */
export function crunch(t: number): number {
  const u = (t - BEAK_BITE_AT + 0.02) / 0.34;
  return u >= 0 && u <= 1 ? u : -1;
}

/** The parrotfish's own beak, 0 shut .. ~0.4: shut, but for one quick snap down on the lip at the first heave. */
export function parrotJaw(t: number): number {
  const s = t - (BEAK_BITE_AT - 0.1);
  return s > 0 && s < 0.1 ? 0.4 * Math.sin((Math.PI * s) / 0.1) : 0;
}

/** The beak this far (of its length) inside the lips in frame 1: the jaws round its beak and brow, the eye just outside. */
export const IN_AT_START = 0.06;

/**
 * How far in it is, a share of its length past frame 1's: a little at the
 * bite, nothing at the first heave (its beak holds on: it even slips back
 * out a touch), a big step at the next two heaves, all of it on the gulp.
 */
export function insertion(t: number): number {
  if (t < BITE_AT) return 0;
  if (t >= GULP_AT) return 1;
  let d = 0.06 * ramp(t, BITE_AT, BITE_AT + 0.3);
  d -= 0.02 * ramp(t, BEAK_BITE_AT, BEAK_BITE_AT + 0.15);
  d += 0.2 * ramp(t, HEAVES[1], HEAVES[1] + 0.22) - 0.02 * ramp(t, HEAVES[1] + 0.3, HEAVES[2] - 0.1);
  d += 0.22 * ramp(t, HEAVES[2], HEAVES[2] + 0.22);
  return d + (1.02 - d) * ramp(t, SLURP_AT, GULP_AT) ** 1.4;
}

/** The jaws' grip in frame 1: closed down on the parrotfish's head (as wide as it is deep there), not gaping round it. */
export const GRIP_JAW = 1.85;
/** How much wider the jaws stretch as the deep middle of the parrotfish comes to the lips. */
const GRIP_STRETCH = 1.05;

/**
 * The jaw: #21's (the strike, held wide, snapped shut on the gulp, two
 * chews), but clamped down on the parrotfish all through the tussle: as
 * wide as it is deep at the lips, stretching wider at each heave.
 */
export function viperJaw(t: number): number {
  const base = gapeJaw(t);
  const u = seam(t);
  // The strike round the loop point opens only as far as the grip.
  if (u < 0 && u >= -0.45) return Math.min(base, GRIP_JAW);
  if (t >= GULP_AT) return base;
  const heave = Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.1) / 0.4)))) * 0.18;
  const deep = GRIP_STRETCH * ramp(insertion(t), 0, 0.45);
  return Math.min(base, GRIP_JAW + deep + heave);
}

/** A whole parrotfish in the belly: round and deep. */
const BELLY_SIZE = 1.45;
const BELLY_WIDTH = 0.62;

/** The parrotfish in the throat, then the belly: a round lump sliding down, going down as it's digested. */
export function viperBelly(t: number): { readonly size: number; readonly at: number; readonly width: number } {
  const hinge = 0.3;
  if (t < GULP_AT) {
    const inside = Math.max(0, (IN_AT_START + insertion(t) * (1 - IN_AT_START)) * DRAWN_PARROT_LEN - 0.25 * VIPER_LEN) / VIPER_LEN;
    return { size: Math.min(0.9, inside * 3.2), at: hinge + 0.05 + inside * 0.4, width: 0.18 + inside * 0.8 };
  }
  const s = t - GULP_AT;
  const pop = 1 + 0.15 * Math.exp(-6 * s) * Math.sin(16 * s);
  return { size: BELLY_SIZE * pop * (1 - ramp(t, 7.4, 9.6)), at: lerp(0.46, 0.52, ramp(t, GULP_AT, 6)), width: BELLY_WIDTH };
}

// ---------------------------------------------------------------- the parrotfish

const SNOUT_DX = 0.47 + ((0.5 - IN_AT_START) * DRAWN_PARROT_LEN) / VIPER_LEN;
const PARROT_REL = [
  { t: 0, dx: SNOUT_DX, dy: 0.1 },
  { t: 0.22, dx: SNOUT_DX + 0.02, dy: 0.1 },
  { t: DESSERT_FROM, dx: 1.4, dy: 0.02 },
  { t: 9.4, dx: 1.24, dy: 0.06 },
  { t: 10.5, dx: 1.15, dy: 0.1 },
  { t: SPOT_AT, dx: 1.12, dy: 0.1 },
  { t: 11.75, dx: SNOUT_DX + 0.05, dy: 0.1 },
] as const;
const PARROT_KEYS: readonly PathKey[] = PARROT_REL.map((k) => {
  const p = viperPath(k.t);
  const len = VIPER_LEN * stageOf(k.t);
  return { t: k.t, x: p.x + k.dx * len, y: p.y + k.dy * len };
});
const parrotPath = zoomLoopPath(PARROT_KEYS, LOOP_S, SCALE);

export const isDessert = (t: number): boolean => t >= DESSERT_FROM;

function freeParrot(t: number): WorldFish {
  const f = fishAt('parrotfish', parrotPath(t), DRAWN_PARROT_LEN * stageOf(t), -1, 2, t);
  // It rows along with its pectorals, body level.
  return { ...f, tilt: f.tilt * 0.4, effort: Math.max(f.effort, 0.3) };
}

function viperMouth(t: number): { readonly mid: Pt; readonly down: Pt } {
  const v = viperFish(t);
  const lips = lipsOf('viperfish', viperJaw(t), VIPER_REST);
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

/** The tail fin's flick as the last slurp pulls it past the lips. */
export function tailFlick(t: number): number {
  const s = t - (SLURP_AT + 0.12);
  return s > 0 && s < 0.2 ? Math.sin((Math.PI * s) / 0.2) : 0;
}

/** Its head jerks up into the bite at the first heave (radians, nose up). */
function biteNod(t: number): number {
  const s = t - (BEAK_BITE_AT - 0.12);
  if (s <= 0 || s >= 0.5) return 0;
  return s < 0.12 ? 0.1 * Math.sin((Math.PI / 2) * (s / 0.12)) : 0.1 * (1 - (s - 0.12) / 0.38);
}

/** The parrotfish `d` of its length into the viper's mouth (past frame 1's), beak first. */
function parrotIn(t: number, d: number): WorldFish {
  const { mid, down: u } = viperMouth(t);
  const back = (0.5 - IN_AT_START - d) * DRAWN_PARROT_LEN;
  const thrash = 0.07 * Math.sin(2 * Math.PI * 3 * t + 1) * (1 - d) + 0.2 * tailFlick(t);
  return {
    shape: 'parrotfish',
    x: mid.x - u.x * back,
    y: mid.y - u.y * back,
    length: DRAWN_PARROT_LEN,
    facing: -1,
    tilt: Math.atan2(-u.y, -u.x) + thrash * 0.4 - biteNod(t),
    beat: 2 * Math.PI * 3 * t * 1.6,
    effort: 1,
  };
}

export type ParrotState =
  | { readonly kind: 'gone' }
  | { readonly kind: 'swimming'; readonly fish: WorldFish }
  | { readonly kind: 'swallowed'; readonly fish: WorldFish; readonly squash: number };

export function parrotAt(t: number): ParrotState {
  if (t >= GULP_AT && t < DESSERT_FROM) return { kind: 'gone' };
  if (t < SUCK_FROM || isDessert(t)) return { kind: 'swimming', fish: freeParrot(t) };
  if (t < BITE_AT) {
    const e = ((t - SUCK_FROM) / (BITE_AT - SUCK_FROM)) ** 1.6;
    const from = freeParrot(t);
    const to = parrotIn(t, 0);
    return {
      kind: 'swallowed',
      fish: { ...to, x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), tilt: lerp(from.tilt, to.tilt, e), beat: from.beat },
      squash: lerp(1, SQUEEZE, e),
    };
  }
  return { kind: 'swallowed', fish: parrotIn(t, insertion(t) * (1 - IN_AT_START)), squash: SQUEEZE };
}

/** How squeezed it is drawn: free in the water 1, the gape's height in the jaws, eased in and out round the loop point. */
export function parrotSquash(t: number): number {
  const a = parrotAt(t);
  if (a.kind === 'swallowed') return a.squash;
  const u = seam(t);
  return u > -0.25 && u < 0.3 ? lerp(1, SQUEEZE, clamp01((u + 0.25) / 0.25)) : 1;
}

/** Out of the dark: 1 hidden .. 0 in plain view. */
export const parrotMurk = (t: number): number => (isDessert(t) ? 1 - ramp(t, 8.4, 9.7) : 0);

export const parrotAlarm = fangAlarm;

/** The puff of white sand the next one leaves behind (it's what beaches are made of): 0 none .. 1 a full puff, at `t` since it was let go. */
export const SAND_FROM = 8.85;
export function sandPuff(t: number): number {
  return isDessert(t) ? window01(t, SAND_FROM, 11.3, 0.4) : 0;
}

// ---------------------------------------------------------------- the camera

export const BASE_ZOOM = 690 / VIPER_LEN;

const LEAD: readonly Key[] = [
  { t: 0, at: 0.9, rate: 0 },
  { t: 1.5, at: 0.72 },
  { t: 4.6, at: 0.5 },
  { t: 5.8, at: 0.1 },
  { t: 6.5, at: 0.02 },
  { t: 8.2, at: 0.5 },
  { t: 9.4, at: 0.94 },
  { t: 10.6, at: 0.93 },
  { t: LOOP_S, at: 0.9, rate: 0 },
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

export const SCORE_TEXT = `+${scoreFor(PARROT_SIZE, 1)}`;
export const MEAL_POINTS = growthPointsFor(PARROT_SIZE);

export function growthBar(t: number): { readonly fill: number; readonly alpha: number } {
  const fill = lerp(POINTS_BEFORE, POINTS_BEFORE + MEAL_POINTS, ramp(t, GULP_AT, GULP_AT + 0.4)) / GOAL;
  return { fill, alpha: window01(t, 0.45, 8.6, 0.4) };
}
