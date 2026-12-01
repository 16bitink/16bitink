import type { Pt } from '../../../src/art/pen';
import { clamp01, curveAt, lerp, ramp, type Key } from '../short';
import type { GullLook } from './gull';
import { BITE_AT, D, DESSERT_FROM, fishAt, fishK, GULL_K, GULP_AT, gullAlarm, HEAVES, LOOP_S, SCALE, SLURP_AT, SPOT_AT, XE } from './story';
import { inMouth, mouthFrame, fishPoint } from './trevally';

/**
 * The gull's side of it (story.ts has the beat table): held across the jaws
 * by its belly, worked round to go in head first, folded, heaved in, its
 * tail and pink feet kicking last; then the next one gliding in. Also the
 * splashes, bubbles and the one small feather.
 */

export interface GullPose {
  /** Stage px. */
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  /** 1 facing as drawn, -1 mirrored (turned round to go in head first, back still up). */
  readonly flip: number;
  /** Stage px per own unit. */
  readonly k: number;
  readonly look: GullLook;
  /** Inside the jaws: drawn clipped to the gape. */
  readonly held: boolean;
}

/** The hold, in the mouth's frame (fish units): across the jaws by its belly on frame 1, head first by the third heave. */
export const HOLD_ANGLE = 0.95;
const HOLD: Pt = { x: -95, y: -5 };
const DEPTH: readonly Key[] = [
  { t: 0, at: HOLD.x, rate: 0 }, { t: BITE_AT, at: HOLD.x, rate: 0 }, { t: 0.9, at: HOLD.x - 10, rate: 0 }, { t: 1.6, at: 120 }, { t: HEAVES[0] - 0.05, at: 150, rate: 0 },
  { t: HEAVES[0] + 0.25, at: 120, rate: 0 }, { t: HEAVES[1] - 0.05, at: 115, rate: 0 }, { t: HEAVES[1] + 0.25, at: 50, rate: 0 }, { t: HEAVES[2] - 0.05, at: 45, rate: 0 },
  { t: HEAVES[2] + 0.25, at: -8, rate: 0 }, { t: SLURP_AT - 0.05, at: -14, rate: 0 }, { t: GULP_AT, at: -700 },
];
/** The swing from across the jaws to head first. */
export const turnAt = (t: number): number => ramp(t, 0.9, 2.2);
export const gullGone = (t: number): boolean => t >= GULP_AT && t < DESSERT_FROM;

/** Wings: wide and beating on frame 1, folded in as they hit the water. */
const wingsAt = (t: number): number => (t < DESSERT_FROM ? 1 - ramp(t, 0.85, 1.45) : 1);
/** Wing beats, a whole number per loop: fast and frantic while held, slow for the glide. */
function beatAt(t: number): number {
  const panic = t < DESSERT_FROM ? 1 - ramp(t, 1.0, 1.5) : ramp(t, SPOT_AT, SPOT_AT + 0.15);
  const glide = t >= DESSERT_FROM ? 1 - panic : 0;
  return 0.38 * panic * Math.sin((2 * Math.PI * 66 * t) / LOOP_S) + 0.16 * glide * Math.sin((2 * Math.PI * 18 * t) / LOOP_S) ** 3;
}
/** Kicks, a whole number per loop: hard as only the feet are out. */
const kickAt = (t: number): number => (t < DESSERT_FROM ? (2 * Math.PI * 30 * t) / LOOP_S + 0.6 * ramp(t, HEAVES[2], SLURP_AT) * Math.sin((2 * Math.PI * 54 * t) / LOOP_S) : (2 * Math.PI * 30 * t) / LOOP_S);
/** Its eye wide from the "!" until its head is in. */
const wideAt = (t: number): number => (t < DESSERT_FROM ? 1 - ramp(t, 2.2, 2.5) : ramp(t, SPOT_AT - 0.03, SPOT_AT + 0.08));

function lookAt(t: number, k: number): GullLook {
  const held = t < DESSERT_FROM || t > 11.6;
  const legsOut = t < DESSERT_FROM ? 1 : ramp(t, SPOT_AT, LOOP_S);
  return {
    wings: wingsAt(t), beat: beatAt(t), raise: held ? 1 : ramp(t, SPOT_AT, LOOP_S), alarm: wideAt(t), legs: legsOut,
    kick: kickAt(t), trail: t < DESSERT_FROM ? turnAt(t) : 0, scale: k,
  };
}

/** The gull held in the jaws at time t (in the mouth of the fish at t). */
/** Held, turned round head first: it turns about its own upright axis (mirrored), so its back stays up the whole way. */
function heldPose(t: number): Place {
  const f = mouthFrame(fishAt(t));
  // The next gull is taken just as the first was: across the jaws.
  const u = t < DESSERT_FROM ? turnAt(t) : 0;
  const swing = Math.cos(Math.PI * ramp(u, 0.3, 0.7));
  const c = inMouth(f, { x: t < DESSERT_FROM ? curveAt(DEPTH, t).at : HOLD.x, y: HOLD.y * (1 - u) });
  return { x: c.x, y: c.y, rot: Math.atan2(f.ex.y, f.ex.x) + lerp(HOLD_ANGLE, 0, u), flip: Math.sign(swing || 1) * Math.max(0.12, Math.abs(swing)), k: f.k * GULL_K };
}

interface Place { readonly x: number; readonly y: number; readonly rot: number; readonly flip: number; readonly k: number }

/** The next gull's glide, low over the sea, in from the left. */
function glidePose(t: number): Place {
  const u = (t - DESSERT_FROM) / (LOOP_S - DESSERT_FROM);
  return { x: lerp(XE - 900, XE + 520, u), y: -(100 + 230 * ramp(t, SPOT_AT - 0.1, 11.9)) * SCALE + 18 * Math.sin(2.2 * t), rot: 0.06 * Math.sin(1.3 * t) - 0.04, flip: 1, k: fishK(t) * GULL_K };
}

const GRAB_FROM = 11.72;

export function gullAt(t: number): GullPose | null {
  if (gullGone(t)) return null;
  if (t < DESSERT_FROM) return { ...heldPose(t), look: lookAt(t, 0), held: true };
  const g = glidePose(t);
  const u = ramp(t, GRAB_FROM, LOOP_S);
  const h = u > 0 ? heldPose(t) : g;
  const p = { x: lerp(g.x, h.x, u), y: lerp(g.y, h.y, u), rot: lerp(g.rot, h.rot, u), flip: 1, k: lerp(g.k, h.k, u) };
  return { ...p, look: lookAt(t, 0), held: u > 0.85 };
}

/** The gull's alarm "!" (0 .. ~1.25 as it pops). */
export const gullExclaim = gullAlarm;

/** The point of the gull in stage px. */
export function gullPoint(g: GullPose, q: Pt): Pt {
  const [c, s] = [Math.cos(g.rot), Math.sin(g.rot)];
  const x = q.x * g.flip;
  return { x: g.x + g.k * (x * c - q.y * s), y: g.y + g.k * (x * s + q.y * c) };
}

// ---------------------------------------------------------------- the water's side of it

export interface Splash { readonly at: number; readonly x: number; readonly size: number }

/** Where the fish breaks the surface and where it falls back in, stage px of the loop's first half. */
/** Where the fish's middle line crosses the waterline at t (stage x). */
function crossingX(t: number): number {
  const f = fishAt(t);
  const along = Math.max(-450, Math.min(450, f.y / (f.k * Math.sin(f.tilt) || 1e-6)));
  return fishPoint(f, { x: along, y: 0 }).x;
}
export const BREACH: Splash = { at: 11.55 - LOOP_S, x: crossingX(0), size: 0.85 };
export const REENTRY: Splash = { at: 1.42, x: crossingX(1.5), size: 1 };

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

/** The one small grey feather: out of the lips at the gulp, drifting down and away. */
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
