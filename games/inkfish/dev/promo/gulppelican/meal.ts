import type { PelicanHead } from '../pelican/rig';
import type { Pt } from '../../../src/art/pen';
import { clamp01, curveAt, lerp, ramp, type Key } from '../short';
import type { PelicanLook } from './pelican';
import { BITE_AT, D, DESSERT_FROM, fishAt, fishK, GULP_AT, HEAVES, LOOP_S, PEL_K, pelicanAlarm, SCALE, SLURP_AT, SPOT_AT, XE } from './story';
import { fishPoint, inMouth, mouthFrame } from './trevally';

/**
 * The pelican's side of it (story.ts has the beat table): held across the
 * jaws by its belly, bill shut, legs kicking; worked round to lie along the
 * mouth, back up, and heaved in tail first, so its face and long bill stay
 * out to the last: the neck stretched forward, the eye wide, the bill the
 * last bit to be slurped in. Then the next pelican, resting on
 * the sea after a plunge as the game's pelicans do, paddles in. Also the
 * splashes, bubbles and the one small feather.
 */

export interface MealPose {
  /** Stage px. */
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  /** 1 facing as drawn (always: it goes in tail first, its back up). */
  readonly flip: number;
  /** Stage px per own unit. */
  readonly k: number;
  readonly look: PelicanLook;
  /** Inside the jaws: drawn clipped to the gape. */
  readonly held: boolean;
}

// ---------------------------------------------------------------- the head

/** Taken: neck up, the bill pointing forward and down, shut, the pouch a slack hammock under it; eye wide. */
const PANIC: PelicanHead = { x: 120, y: -300, a: 1.02, gape: 0, sack: 30, bulge: 0.45, seeThrough: 0, alarm: 1, squint: 0 };
/** Going in tail first: the neck stretched forward along the body, the bill out ahead. */
const STRETCH: PelicanHead = { ...PANIC, x: 204, y: -158, a: 0.3, sack: 26 };
/** Resting on the sea: the bill down on the breast, as pelicans sit. */
const AFLOAT: PelicanHead = { x: 134, y: -292, a: 0.92, gape: 0, sack: 22, bulge: 0.4, seeThrough: 0, alarm: 0, squint: 0 };

function blendHead(a: PelicanHead, b: PelicanHead, u: number): PelicanHead {
  const v = clamp01(u);
  const m = (p: number, q: number): number => lerp(p, q, v);
  return { x: m(a.x, b.x), y: m(a.y, b.y), a: m(a.a, b.a), gape: 0, sack: m(a.sack, b.sack), bulge: m(a.bulge, b.bulge), seeThrough: 0, alarm: m(a.alarm, b.alarm), squint: 0 };
}

// ---------------------------------------------------------------- the hold

/** The hold, in the mouth's frame (fish units): across the jaws by its belly on frame 1, along the mouth by the first heave, a step deeper at each. */
export const HOLD_ANGLE = 0.1;
const HOLD: Pt = { x: -160, y: 48 };
const DEPTH: readonly Key[] = [
  { t: 0, at: HOLD.x, rate: 0 }, { t: BITE_AT, at: HOLD.x, rate: 0 }, { t: 0.9, at: HOLD.x - 10, rate: 0 }, { t: 1.6, at: -150 }, { t: HEAVES[0] - 0.05, at: -140, rate: 0 },
  { t: HEAVES[0] + 0.25, at: -190, rate: 0 }, { t: HEAVES[1] - 0.05, at: -180, rate: 0 }, { t: HEAVES[1] + 0.25, at: -240, rate: 0 }, { t: HEAVES[2] - 0.05, at: -232, rate: 0 },
  { t: HEAVES[2] + 0.25, at: -300, rate: 0 }, { t: SLURP_AT - 0.05, at: -290, rate: 0 }, { t: GULP_AT, at: -1150 },
];
/** The swing from across the jaws to lying along the mouth. */
export const turnAt = (t: number): number => ramp(t, 0.9, 2.2);
export const mealGone = (t: number): boolean => t >= GULP_AT && t < DESSERT_FROM;

/** Kicks, a whole number per loop: hard as only the feet are out. */
function kickAt(t: number): number {
  const hard = t < DESSERT_FROM ? ramp(t, HEAVES[2] - 0.3, HEAVES[2]) : 0;
  return (2 * Math.PI * 27 * t) / LOOP_S + 0.8 * hard * Math.sin((2 * Math.PI * 54 * t) / LOOP_S);
}

/** The legs: kicking forward past the lower lip while held, swept back along the tail as it goes in (so they go in with it), paddling under it on the sea. */
function legsAt(t: number, held: boolean, trail: number): readonly [number, number] {
  const k = kickAt(t);
  const amp = held ? 0.45 * (1 - 0.6 * trail) : 0.3;
  const base = held ? -1.05 + 2.4 * trail : 0.55;
  return [base + amp * Math.sin(k), base + amp * Math.sin(k + 2.4)];
}

function lookAt(t: number): PelicanLook {
  if (t < DESSERT_FROM) {
    return { head: blendHead(PANIC, STRETCH, turnAt(t)), legs: legsAt(t, true, turnAt(t)) };
  }
  // Afloat, then the "!", then taken.
  const wide = ramp(t, SPOT_AT - 0.03, SPOT_AT + 0.12);
  const head = blendHead(AFLOAT, PANIC, wide);
  const taken = ramp(t, GRAB_FROM, GRAB_FROM + 0.2);
  return { head, legs: legsAt(t, taken > 0.5, 0) };
}

interface Place { readonly x: number; readonly y: number; readonly rot: number; readonly flip: number; readonly k: number }

/** Held: across the jaws, swung round to lie along the mouth, back up the whole way. */
function heldPose(t: number): Place {
  const f = mouthFrame(fishAt(t));
  // The next pelican is taken just as the first was: across the jaws.
  const u = t < DESSERT_FROM ? turnAt(t) : 0;
  const c = inMouth(f, { x: t < DESSERT_FROM ? curveAt(DEPTH, t).at : HOLD.x, y: HOLD.y * (1 - u) });
  return { x: c.x, y: c.y, rot: Math.atan2(f.ex.y, f.ex.x) + lerp(HOLD_ANGLE, 0, u), flip: 1, k: f.k * PEL_K };
}

/** How high the pelican's middle rides on the sea, own units above the waterline (its belly under, its back well up). */
const FLOAT = 26;

/** The next pelican, resting on the sea, paddling in from the left with a gentle bob. */
function floatPose(t: number): Place {
  const k = fishK(t) * PEL_K;
  const bob = 6 * Math.sin((2 * Math.PI * 4 * t) / LOOP_S) * SCALE;
  // It paddles in ahead of the fish's head and slows, so the jaws come up under it from behind.
  const w = clamp01((t - DESSERT_FROM) / (GRAB_FROM - DESSERT_FROM));
  return { x: XE + 145 - 1350 * (1 - w) ** 1.6, y: -FLOAT * k + bob, rot: 0.03 * Math.sin((2 * Math.PI * 3 * t) / LOOP_S), flip: 1, k };
}

const GRAB_FROM = 11.48;

export function mealAt(t: number): MealPose | null {
  if (mealGone(t)) return null;
  if (t < DESSERT_FROM) return { ...heldPose(t), look: lookAt(t), held: true };
  const g = floatPose(t);
  const u = ramp(t, GRAB_FROM, GRAB_FROM + 0.2);
  const h = u > 0 ? heldPose(t) : g;
  const p = { x: lerp(g.x, h.x, u), y: lerp(g.y, h.y, u), rot: lerp(g.rot, h.rot, u), flip: 1, k: lerp(g.k, h.k, u) };
  return { ...p, look: lookAt(t), held: u > 0.04 };
}

/** The pelican's alarm "!" (0 .. ~1.25 as it pops). */
export const mealExclaim = pelicanAlarm;

/** The point of the pelican (its own units, body's middle at the origin) in stage px. */
export function mealPoint(g: MealPose, q: Pt): Pt {
  const [c, s] = [Math.cos(g.rot), Math.sin(g.rot)];
  const x = q.x * g.flip;
  return { x: g.x + g.k * (x * c - q.y * s), y: g.y + g.k * (x * s + q.y * c) };
}

// ---------------------------------------------------------------- the water's side of it

export interface Splash { readonly at: number; readonly x: number; readonly size: number }

/** Where the fish's middle line crosses the waterline at t (stage x). */
function crossingX(t: number): number {
  const f = fishAt(t);
  const along = Math.max(-450, Math.min(450, f.y / (f.k * Math.sin(f.tilt) || 1e-6)));
  return fishPoint(f, { x: along, y: 0 }).x;
}
/** Where the fish breaks the surface and where it falls back in, stage px of the loop's first half. */
export const BREACH: Splash = { at: 11.55 - LOOP_S, x: crossingX(0), size: 0.95 };
export const REENTRY: Splash = { at: 1.42, x: crossingX(1.5), size: 1.15 };

/** A splash's age at t, counting the loop round (the breach is seen on both sides of the seam). */
export function splashAge(s: Splash, t: number): number {
  const a = t - s.at;
  return a > LOOP_S / 2 ? a - LOOP_S : a;
}

/** A splash seen at t: in the second half of the loop its stage place is scaled up with the fish. */
export function splashPlace(s: Splash, t: number): { x: number; size: number } {
  return t > DESSERT_FROM ? { x: s.x * SCALE + D, size: s.size * SCALE } : { x: s.x, size: s.size };
}

export interface Bubble { readonly x: number; readonly y: number; readonly r: number; readonly alpha: number }

const BUBBLES = Array.from({ length: 26 }, (_, i) => ({ born: 1.45 + ((i * 0.37) % 3.4), dx: ((i * 53) % 90) - 45, r: 5 + ((i * 7) % 9), from: i % 3 }));

/** Bubbles from the dive and the gills while it heaves, rising to the surface. */
export function bubblesAt(t: number): Bubble[] {
  if (t < 1.45 || t > 7) return [];
  return BUBBLES.flatMap((b) => {
    const age = t - b.born;
    if (age < 0 || age > 2.2) return [];
    const f = fishAt(b.born);
    const o = fishPoint(f, b.from === 0 ? { x: 470, y: 30 } : b.from === 1 ? { x: 270, y: -60 } : { x: 260, y: 120 });
    const y = o.y - age * (140 + b.r * 8);
    if (y < 8) return [];
    return [{ x: o.x + b.dx * 0.4 + 14 * Math.sin(age * 5 + b.dx), y, r: b.r, alpha: 0.8 * (1 - clamp01((age - 1.6) / 0.6)) }];
  });
}

/** The one small white feather: out of the lips at the gulp, drifting down and away. */
export function featherAt(t: number): { x: number; y: number; rot: number; alpha: number; k: number } | null {
  const s = t - GULP_AT - 0.1;
  if (s < 0 || s > 3.1) return null;
  const f = fishAt(GULP_AT + 0.1);
  const o = fishPoint(f, { x: 500, y: 10 });
  return {
    x: o.x + 70 * s + 26 * Math.sin(2.4 * s), y: o.y - 60 * Math.exp(-3 * s) + 38 * s, rot: 0.5 * Math.sin(2.4 * s + 0.5),
    alpha: Math.min(1, s / 0.15) * (1 - ramp(s, 2.3, 3.1)), k: fishK(t),
  };
}
