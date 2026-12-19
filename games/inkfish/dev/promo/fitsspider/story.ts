import { scoreFor } from '../../../src/logic/sizing';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { FANG_LEN, lipTips, mouthFrame, texScale, type FangLook, type Pt } from '../fitsornot/fang';
import type { NextCard } from '../fitsornot/nextCard';
import { ARM_SEGS, CLAW_LEN, SHOULDER, type CrabPose, type LegAngles } from './crab';

/**
 * "Fits Or Not?" episode 1 (queue #189): Fang the viperfish and a spider crab
 * (docs/series-fits-or-not.md). Silent, 12 s.
 *
 *   0     frame 1: the crab already gripped in Fang's jaws, its shell between his lips, eight long legs
 *         splayed round them; "fits or not?"; the tag "FANG · MEAL 1/10"
 *   1.15  one cheliped reaches back; 1.45 it PINCHES his upper lip: "Pinched!", his eyes squeeze and water
 *   2.3   heave: he yanks, the claw lets go, the legs come off his face; 2.95, 3.55 heaves: the shell goes in
 *   4.0   the last slurp: the legs stream in; 4.45 GULP, one long leg still out of his lips
 *   5.0   the leg slurped in like spaghetti, 5.45 pop; "how did THAT fit"; the camera eases back to show the belly
 *   7.2   "the biggest spider crabs are 12 ft (3.7 m) claw to claw"; 7.3 a burp
 *   10.35 the next meal: a sea urchin's silhouette, "next: ???"; at 12 the cut back to frame 1.
 *
 * A fixed camera: Fang is placed straight on screen (px). The crab is drawn in
 * his mouth's frame in its own units (crab.ts), scaled with his drawing.
 */
export const LOOP_S = 12;

export const PINCH_REACH = 1.15;
export const PINCH_AT = 1.45;
export const HEAVES = [2.3, 2.95, 3.55] as const;
export const LET_GO = HEAVES[0];
export const SLURP_AT = 4.0;
export const GULP_AT = 4.45;
export const POKE_PULL = 5.0;
export const POKE_POP = 5.45;
export const BURP_AT = 7.3;
export const CARD: NextCard = { mode: 'mystery', from: 10.35, loopS: LOOP_S };

/** The spider crab's size: the dropoff chapter spawns them at 28 to 58 (levels/bottom.ts); this one is as big as Fang can take. */
export const SPIDER_SIZE = 54;
export const SCORE_TEXT = `+${scoreFor(SPIDER_SIZE, 1)}`;

const DEG = Math.PI / 180;
/** The crab drawn a touch smaller than Fang's drawing scale, so its splayed legs fit between the caption and the credit. */
export const CRAB_K = 0.93;

// ---------------------------------------------------------------- Fang

/** Where his upper lip's tip is in frame 1, and after the camera eases back to show his full belly. */
const NOSE_0 = { x: 470, y: 740 } as const;
const NOSE_1 = { x: 800, y: 740 } as const;
const LEN_1 = 740;
/** His grip in frame 1: the jaws as wide as the shell is broad at his lips. */
export const GRIP_JAW = 1.55;

/** A pulse 0 .. 1 .. 0 starting at `at`, `len` s long. */
const pulse = (t: number, at: number, len: number): number => (t > at && t < at + len ? Math.sin((Math.PI * (t - at)) / len) : 0);
const heave = (t: number): number => Math.max(0, ...HEAVES.map((h) => pulse(t, h - 0.05, 0.38)));

export function fangJaw(t: number): number {
  if (t < GULP_AT) {
    const grip = GRIP_JAW + 0.05 * Math.sin(2 * Math.PI * 4 * t);
    const ouch = 0.3 * pulse(t, PINCH_AT, 0.3);
    const enter = 0.5 * ramp(t, HEAVES[1], HEAVES[2] + 0.3);
    const slurp = 0.35 * ramp(t, SLURP_AT - 0.1, SLURP_AT + 0.1);
    const open = grip + ouch + 0.22 * heave(t) + enter + slurp;
    return open * (1 - ramp(t, GULP_AT - 0.07, GULP_AT));
  }
  const chews = Math.max(pulse(t, GULP_AT + 0.3, 0.2), pulse(t, GULP_AT + 0.7, 0.2)) * 0.3;
  return Math.max(chews, 0.55 * pulse(t, BURP_AT, 0.4));
}

export function fangEyes(t: number): 'squeeze' | 'happy' | null {
  if (t >= PINCH_AT && t < PINCH_AT + 0.8) return 'squeeze';
  if (HEAVES.some((h) => t > h - 0.05 && t < h + 0.35)) return 'squeeze';
  if (t > SLURP_AT - 0.05 && t < GULP_AT + 0.3) return 'squeeze';
  if (t >= POKE_PULL && t < POKE_POP + 0.1) return 'squeeze';
  if (t >= GULP_AT + 0.3 && t < 10.3) return 'happy';
  return null;
}

/** His eyes watering after the pinch: 0 .. 1. */
export const tears = (t: number): number => window01(t, PINCH_AT + 0.05, 3.3, 0.2);

/** The gulp's squash: 0 .. 1. */
export const gulpSnap = (t: number): number => pulse(t, GULP_AT - 0.02, 0.18) + 0.5 * pulse(t, POKE_POP - 0.02, 0.14);

/** How far the camera has eased back after the gulp: 0 .. 1. */
export const pullBack = (t: number): number => ramp(t, 4.9, 6.3);

export function fangAt(t: number): FangLook {
  const pull = pullBack(t);
  const length = lerp(FANG_LEN, LEN_1, pull);
  const k = length / 188;
  const h = heave(t);
  const nose = { x: lerp(NOSE_0.x, NOSE_1.x, pull) - 22 * h, y: lerp(NOSE_0.y, NOSE_1.y, pull) + 5 * Math.sin((2 * Math.PI * t) / 3) };
  const snap = gulpSnap(t);
  const base: FangLook = {
    x: nose.x - 95 * k, y: nose.y, length, tilt: 0.05 * h - 0.06 * pulse(t, PINCH_AT, 0.25),
    jaw: fangJaw(t), eyes: fangEyes(t), belly: fangBelly(t), squash: 1 - 0.07 * snap, stretch: 1 + 0.04 * snap,
    beat: 2 * Math.PI * 1.5 * t, effort: 0.25 + 0.5 * h,
  };
  // Keep the upper lip's tip where it was asked to be, whatever the jaw does (it opens mostly downwards).
  const tip = lipTips(base).upper;
  return { ...base, x: base.x + (nose.x - tip.x), y: base.y + (nose.y - tip.y) + 0.0 };
}

/** The crab in his throat, then his belly: a big round lump. */
export function fangBelly(t: number): { readonly size: number; readonly at: number; readonly width: number } {
  if (t < GULP_AT) {
    const inside = clamp01(-crabDepth(t) / 420);
    return { size: 0.95 * inside, at: 0.3 + 0.12 * inside, width: 0.22 + 0.3 * inside };
  }
  const s = t - GULP_AT;
  const pop = 1 + 0.16 * Math.exp(-6 * s) * Math.sin(16 * s);
  return { size: 1.55 * pop * (1 - 0.18 * ramp(t, 6, 10.5)), at: lerp(0.42, 0.45, ramp(t, GULP_AT, 6)), width: 0.56 };
}

// ---------------------------------------------------------------- the crab

/** How far the shell's centre is out of his lips, px at frame 1's scale (negative is inside): gripped, then a step at each heave, then the slurp. */
const DEPTH: readonly Key[] = [
  { t: 0, at: 58, rate: 0 },
  { t: 2.22, at: 58, rate: 0 },
  { t: 2.5, at: 34 },
  { t: 2.9, at: 20, rate: 0 },
  { t: 3.15, at: -80 },
  { t: 3.5, at: -92, rate: 0 },
  { t: 3.75, at: -185 },
  { t: SLURP_AT, at: -200, rate: 0 },
  { t: GULP_AT, at: -520, rate: -900 },
];
export const crabDepth = (t: number): number => curveAt(DEPTH, t).at;
export const crabGone = (t: number): boolean => t >= GULP_AT;

/** The legs come off his face at the first heave and trail out of his mouth: 0 splayed .. 1 trailing. */
export const fold = (t: number): number => ramp(t, LET_GO - 0.02, LET_GO + 0.25);
/** The last slurp straightens them like noodles. */
const stream = (t: number): number => ramp(t, SLURP_AT - 0.25, GULP_AT);

/** Splayed: the legs' angles off the crab's front (degrees, towards its side), upper side then lower. */
const SPLAY = [[30, 56, 84, 104], [30, 60, 92, 126]] as const;
const TRAIL = [10, 16, 22, 29] as const;
/** How each leg's joints bend: the front legs curve forward, the back ones back. */
const CURL = [[-24, -10, -20], [-28, -14, -24], [28, 14, 26], [22, 10, 24]] as const;

/** Whether a leg lies over Fang's face (drawn over him) rather than in his jaws. */
export const legOverFace = (side: 0 | 1, leg: number, t: number): boolean => fold(t) < 0.5 && SPLAY[side][leg]! > 80;

function legAngles(side: 0 | 1, leg: number, t: number): LegAngles {
  const s = side === 0 ? -1 : 1;
  const f = fold(t);
  const st = stream(t);
  const theta = lerp(SPLAY[side][leg]!, TRAIL[leg]!, f);
  const curl = CURL[leg]!.map((c) => c * (1 - 0.8 * f));
  const scrabble = (1 - 0.5 * f) * 7 * Math.sin(2 * Math.PI * 1.6 * t + leg * 1.3 + side * 2);
  const out: number[] = [];
  let a = theta + scrabble;
  for (let k = 0; k < 4; k++) {
    if (k > 0) a += curl[k - 1]!;
    // Trailing out of his mouth they wave like noodles in the current, straighter as they're slurped.
    const wave = f * (1 - 0.6 * st) * 10 * k * Math.sin(2 * Math.PI * 2.1 * t - k * 1.1 + leg + side * 1.7);
    out.push(s * (a + wave) * DEG);
  }
  return out as unknown as LegAngles;
}

/** Two-bone reach: arm and forearm angles from `base` to `target` (crab units), elbow bent to the side `bend`. */
function reach(base: Pt, target: Pt, bend: 1 | -1): { readonly a0: number; readonly a1: number } {
  const [l1, l2] = ARM_SEGS;
  const dx = target.x - base.x;
  const dy = target.y - base.y;
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(dx, dy)));
  const toward = Math.atan2(dy, dx);
  const inner = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const a0 = toward + bend * inner;
  const elbow = { x: base.x + Math.cos(a0) * l1, y: base.y + Math.sin(a0) * l1 };
  return { a0, a1: Math.atan2(target.y - elbow.y, target.x - elbow.x) };
}

/** The crab's frame in Fang's mouth: centre (px, mouth frame), turn, and crab units per... screen px per crab unit. */
export function crabPlace(t: number, f: FangLook = fangAt(t)): { readonly at: Pt; readonly turn: number; readonly k: number } {
  const k = texScale(f);
  const jiggle = (1 - fold(t)) * 4 * Math.sin(2 * Math.PI * 3 * t);
  return { at: { x: crabDepth(t) * (k / (FANG_LEN / 188)), y: jiggle }, turn: 0.05 * Math.sin(2 * Math.PI * 0.75 * t) * (1 - fold(t)), k: k * CRAB_K };
}

/** How firmly the upper cheliped holds his lip: 0 free .. 1 clamped on it. */
export const pinchHold = (t: number): number => ramp(t, PINCH_REACH, PINCH_AT - 0.05) * (1 - ramp(t, LET_GO, LET_GO + 0.18));

/** Fang's upper lip's tip in the crab's own frame. */
export function lipInCrab(t: number, f: FangLook = fangAt(t)): Pt {
  const place = crabPlace(t, f);
  const half = lipTips(f).gape / 2;
  // Just behind the very tip, on the snout, where the drawing's jaw is solid.
  const p = { x: (-22 - place.at.x) / place.k, y: (-half - 4 - place.at.y) / place.k };
  const c = Math.cos(-place.turn);
  const s = Math.sin(-place.turn);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

export function crabPose(t: number, f: FangLook = fangAt(t)): CrabPose {
  const legs = ([0, 1] as const).map((side) => [0, 1, 2, 3].map((leg) => legAngles(side, leg, t)));
  const fo = fold(t);
  const snap = (i: number): number => 0.5 + 0.5 * Math.sin(2 * Math.PI * 2.2 * t + i * 2);
  const rest = (side: 0 | 1): { a0: number; a1: number; open: number } => {
    const s = side === 0 ? -1 : 1;
    const a0 = lerp(30, 12, fo) * DEG + 0.15 * Math.sin(2 * Math.PI * 1.1 * t + side);
    return { a0: s * a0, a1: s * lerp(-8, 4, fo) * DEG, open: snap(side) * (1 - fo) };
  };
  const hold = pinchHold(t);
  const upperRest = rest(0);
  let upper = upperRest;
  if (hold > 0) {
    // The claw's tip on his lip: the wrist a claw's length short of it.
    const lip = lipInCrab(t, f);
    const base = { x: SHOULDER.x, y: -SHOULDER.y };
    const d = Math.hypot(lip.x - base.x, lip.y - base.y) || 1;
    const wrist = { x: lip.x + ((base.x - lip.x) / d) * CLAW_LEN * 0.8, y: lip.y + ((base.y - lip.y) / d) * CLAW_LEN * 0.8 - 1.5 };
    const r = reach(base, wrist, 1);
    const clamped = t >= PINCH_AT && t < LET_GO;
    upper = { a0: lerp(upperRest.a0, r.a0, hold), a1: lerp(upperRest.a1, r.a1, hold), open: clamped ? 0 : t < PINCH_AT ? 1 : 1 - ramp(t, LET_GO + 0.2, LET_GO + 0.5) };
  }
  return { legs, arms: [upper, rest(1)], eyes: t < PINCH_AT ? 1.3 : 1.1 };
}

/** Whether the upper cheliped is drawn over his lip. */
export const armOverLip = (t: number): boolean => pinchHold(t) > 0.25;

// ---------------------------------------------------------------- the last leg, slurped like spaghetti

/** The last leg out of his shut lips: how much of it is out (px at frame 1's scale) and its wiggle; null once it's in. */
export const LEG_OUT = 430;
export function lastLeg(t: number): { readonly out: number; readonly wiggle: number } | null {
  if (t < GULP_AT || t >= POKE_POP) return null;
  const out = LEG_OUT * (1 - 0.15 * ramp(t, GULP_AT, POKE_PULL - 0.05) - 0.85 * ramp(t, POKE_PULL, POKE_POP) ** 1.5);
  return { out, wiggle: Math.sin(2 * Math.PI * 2.4 * (t - GULP_AT)) * (1 + 1.2 * ramp(t, POKE_PULL, POKE_POP)) };
}

// ---------------------------------------------------------------- texts, shake

/** A floating game text's life: risen 0 .. 1 and visible 0 .. 1, or null. */
export function floatText(t: number, at: number, life: number): { readonly rise: number; readonly alpha: number } | null {
  const since = t - at;
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}
export const pinchedText = (t: number): ReturnType<typeof floatText> => floatText(t, PINCH_AT + 0.03, 1.2);
export const scoreText = (t: number): ReturnType<typeof floatText> => floatText(t, GULP_AT + 0.05, 1.1);

/** Camera shake, px: the grip landing on frame 1, the pinch, the heaves, the gulp, the pop. */
export function shake(t: number): Pt {
  const jolts = [{ at: 0, amp: 10 }, { at: PINCH_AT, amp: 14 }, ...HEAVES.map((h) => ({ at: h + 0.08, amp: 8 })), { at: GULP_AT, amp: 16 }, { at: POKE_POP, amp: 6 }];
  let x = 0;
  let y = 0;
  for (const j of jolts) {
    const s = t - j.at;
    if (s < 0 || s > 0.3) continue;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    x += amp * Math.sin(s * 120);
    y += amp * 0.7 * Math.cos(s * 150);
  }
  return { x, y };
}

/** His mouth's frame, for the render. */
export const mouthAt = (t: number): ReturnType<typeof mouthFrame> => mouthFrame(fangAt(t));
