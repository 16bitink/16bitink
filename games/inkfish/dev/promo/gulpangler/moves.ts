import type { Pt } from '../gulplobster/shell';
import { clamp01, lerp, ramp } from '../short';
import { ROD_ROOT } from './angler';
import {
  eyeTurn, eyeWide, FLASH_AT, frameAngle, GULP_AT, grip, HEAVES, insertion, isDessert, jawTips, lureGlow, mouthFrame, offLine, poke, reach, ROD_LEFT, SLURP_AT,
} from './story';

/**
 * The seadevil's pose over the loop, in the mouth's frame (body units). Every
 * wobble runs a whole number of times in the 12 s loop, and the struggle's
 * moves are blended in from the dessert's by the grip, so the seam matches.
 */

export interface AnglerPose {
  /** The tail fin's tip, and which way the body points (radians). */
  readonly origin: Pt;
  readonly heading: number;
  readonly tailSway: number;
  readonly flap: number;
  readonly eye: { readonly turn: number; readonly wide: number; readonly shut: number };
  /** The rod's angles on the head: where it rises, and how it curls over. */
  readonly rodRise: number;
  readonly rodCurl: number;
}

/** Which way it lies on screen while out in the water: level, a touch nose-up. */
const LIE = -0.06;
const wave = (t: number, hz: number, phase = 0): number => Math.sin(2 * Math.PI * hz * t + phase);

/** The heaves' tug, 0 .. 1. */
export function tug(t: number): number {
  return Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * clamp01((t - h + 0.1) / 0.45))));
}

/** The flash: the rod whipped back over its head at the viper's face, 0 .. 1. */
export const flashPose = (t: number): number => ramp(t, FLASH_AT - 0.28, FLASH_AT - 0.02) * (1 - ramp(t, FLASH_AT + 0.3, FLASH_AT + 0.75));

/** How much of the struggle shows: 1 from the strike to the gulp. */
const struggle = (t: number): number => (isDessert(t) ? grip(t) : 1);

function heading(t: number): number {
  const across = LIE - frameAngle(mouthFrame(t));
  // As the ball goes in it turns to follow the throat.
  const follow = isDessert(t) ? 0 : 0.7 * ramp(reach(t), 230, 380);
  const thrash = 0.05 * wave(t, 3, 1) * (isDessert(t) ? 1 : 1 - Math.min(1, insertion(t)));
  const drift = 0.02 * wave(t, 0.75);
  return across * (1 - follow) + lerp(drift, thrash, struggle(t));
}

export function poseAt(t: number): AnglerPose {
  const h = heading(t);
  const d = reach(t);
  const s = struggle(t);
  const flash = flashPose(t);
  const swing = lerp(0.09 * wave(t, 0.75, 0.6), 0.26 * wave(t, 2.25, 0.4), s);
  return {
    origin: { x: -d * Math.cos(h), y: -d * Math.sin(h) + offLine(t) },
    heading: h,
    tailSway: lerp(0.16 * wave(t, 1.25), 0.3 * wave(t, 2.5), s),
    flap: lerp(0.7 * wave(t, 1.5), wave(t, 4), s),
    eye: { turn: eyeTurn(t), wide: eyeWide(t), shut: isDessert(t) ? 0 : 0.9 * tug(t) },
    rodRise: lerp(-1.25 + swing, -2.35, flash),
    rodCurl: lerp(1.0 + 0.5 * swing, -0.35, flash),
  };
}

/** A point of the body (its own units) in the mouth's frame. */
export function bodyPoint(pose: Pick<AnglerPose, 'origin' | 'heading'>, q: Pt): Pt {
  const c = Math.cos(pose.heading);
  const s = Math.sin(pose.heading);
  return { x: pose.origin.x + q.x * c - q.y * s, y: pose.origin.y + q.x * s + q.y * c };
}

// ---------------------------------------------------------------- the lure

/** The rod's length (each of its two spans' share of it). */
const ROD = 150;
const SPAN_A = 0.6;
const SPAN_B = 0.55;
export const ROD_TOTAL = ROD * (SPAN_A + SPAN_B);
/** The lips' middle in the mouth's frame, where the rod is snagged once the head is in. */
const SNAG: Pt = { x: 4, y: 0 };

export interface Lure {
  /** In the mouth's frame, body units: where the rod shows from, where it bends, the bulb. */
  readonly from: Pt;
  readonly bend: Pt;
  readonly bulb: Pt;
  readonly glow: number;
}

const along = (p: Pt, a: number, l: number): Pt => ({ x: p.x + l * Math.cos(a), y: p.y + l * Math.sin(a) });

/** The lure in the mouth's frame, or null once it's gone in. */
export function lureAt(t: number): Lure | null {
  const glow = lureGlow(t);
  const left = poke(t);
  if (left) {
    const a = -0.62 + left.wiggle;
    const bend = along(SNAG, a, left.out * 0.55);
    return { from: SNAG, bend, bulb: along(bend, a + 0.75 + 0.6 * left.wiggle, left.out * 0.5), glow };
  }
  if (t >= GULP_AT && !isDessert(t)) return null;
  const pose = poseAt(t);
  const root = bodyPoint(pose, ROD_ROOT);
  const rise = pose.heading + pose.rodRise;
  const curl = pose.rodCurl;
  // Once the head goes in, the rod is caught on the lips: it shows from there, a set length out.
  const inside = isDessert(t) || t < SLURP_AT - 0.3 ? 0 : clamp01((30 - root.x) / 66);
  if (inside <= 0) {
    const bend = along(root, rise, ROD * SPAN_A);
    return { from: root, bend, bulb: along(bend, rise + curl, ROD * SPAN_B), glow };
  }
  const from = { x: lerp(root.x, SNAG.x, inside), y: lerp(root.y, SNAG.y, inside) };
  const out = lerp(ROD_TOTAL, ROD_LEFT, inside);
  const a = lerp(rise, -0.62, inside);
  const c = lerp(curl, 0.75, inside);
  const bend = along(from, a, out * (SPAN_A / (SPAN_A + SPAN_B)));
  return { from, bend, bulb: along(bend, a + c, out * (SPAN_B / (SPAN_A + SPAN_B))), glow };
}

/** How far past the jaws' tips the ball is round again, body units. */
export const SPRING = 110;

/** How the jaws squeeze the ball at `x` along the mouth (body units): 1 free .. the gape's share of its height at and inside the lips. */
export function squeezeAt(t: number, x: number): number {
  const g = grip(t);
  if (g <= 0) return 1;
  const tips = jawTips(t);
  const gape = (tips.lower.y - tips.upper.y) / 2;
  const fit = Math.min(1, (0.95 * gape) / 146);
  const edge = Math.max(tips.upper.x, tips.lower.x);
  // Out of the jaws it springs back round quickly, like a balloon pushed through a ring.
  const u = clamp01((x - edge + 6) / SPRING);
  const s = lerp(fit, 1, 1 - (1 - u) ** 2.4);
  return lerp(1, s, g);
}
