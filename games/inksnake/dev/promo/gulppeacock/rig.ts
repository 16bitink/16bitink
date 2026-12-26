import type { Pt } from '../sprites';
import { ramp } from '../short';
import { BODY_LEN, freeGape, HINGE, mealAt, NECK_W, snoutAt, tiltAt, U } from './story';

/**
 * The python's shape at a moment, in world px. The jaws aren't stiff pieces
 * hinged on: each is one curve, lying on the meal and running on into the
 * neck, so the head is joined to the body at every gape.
 */
const STEP = 5;
/** Finer along the jaws, which bend. */
const JAW_STEP = 2.5;
/** The skull's and the chin's depth off the lip, art units. */
export const SKULL = 12.4;
export const CHIN = 9.8;
/** Where the head's own depth gives way to the body's: from, to, px behind the snout. */
const BLEND = { from: 32 * U, to: 68 * U } as const;
/** The art's x at the snout. */
export const SNOUT_X = 45.6;
const SKIN = 14;

const ARC = { x: 1560, y: 1010, r: 235 } as const;

/** Where the body lies behind the snout: out to the right, round, and back along the foreground. */
function spineFrom(p: Pt, tilt: number): readonly Pt[] {
  const raw: Pt[] = [];
  const back = { x: Math.cos(tilt), y: Math.sin(tilt) };
  const straight = 420;
  for (let s = 0; s < straight; s += STEP) raw.push({ x: p.x + back.x * s, y: p.y + back.y * s });
  const from = { x: p.x + back.x * straight, y: p.y + back.y * straight };
  const reach = (ARC.x - from.x) * 0.45;
  const c1 = { x: from.x + back.x * reach, y: from.y + back.y * reach };
  const c2 = { x: ARC.x - reach, y: ARC.y };
  for (let i = 0; i < 140; i++) {
    const [k, m] = [i / 140, 1 - i / 140];
    const [w0, w1, w2, w3] = [m * m * m, 3 * m * m * k, 3 * m * k * k, k * k * k];
    raw.push({ x: w0 * from.x + w1 * c1.x + w2 * c2.x + w3 * ARC.x, y: w0 * from.y + w1 * c1.y + w2 * c2.y + w3 * ARC.y });
  }
  for (let i = 0; i < 160; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 160;
    raw.push({ x: ARC.x + ARC.r * Math.cos(a), y: ARC.y + ARC.r + ARC.r * Math.sin(a) });
  }
  for (let x = 0; x < 2600; x += STEP) raw.push({ x: ARC.x - x, y: ARC.y + 2 * ARC.r + 38 * (1 - Math.cos(x / 230)) * Math.min(1, x / 500) });
  return resample(raw);
}

function resample(raw: readonly Pt[]): readonly Pt[] {
  const out: Pt[] = [raw[0]!];
  let carry = 0;
  for (let i = 1; i < raw.length && out.length <= BODY_LEN / STEP + 1; i++) {
    const [a, b] = [raw[i - 1]!, raw[i]!];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let s = STEP - carry;
    while (s <= len) {
      out.push({ x: a.x + ((b.x - a.x) * s) / len, y: a.y + ((b.y - a.y) * s) / len });
      s += STEP;
    }
    carry = len - (s - STEP);
  }
  return out;
}

export interface Station {
  readonly d: number;
  readonly p: Pt;
  readonly top: Pt;
  readonly bottom: Pt;
  readonly stretch: number;
}
/** A place along a jaw: the lip's line there, which way is out of it, and its depth as a share of the art's. */
export interface JawPoint {
  readonly d: number;
  readonly lip: Pt;
  readonly out: Pt;
  readonly share: number;
}
export interface Rig {
  readonly snout: Pt;
  readonly forward: Pt;
  readonly body: readonly Station[];
  readonly upper: readonly JawPoint[];
  readonly lower: readonly JawPoint[];
  /** How far apart the lips are at the snout. */
  readonly gape: number;
}

type Side = 'top' | 'bottom';
const smoothMax = (a: number, b: number): number => (Math.max(0, a) ** 5 + Math.max(0, b) ** 5) ** 0.2;

function softMeal(t: number, d: number, side: Side): number {
  let sum = 0;
  for (let i = -3; i <= 3; i++) sum += mealAt(t, Math.max(0, d + i * 14), side);
  return sum / 7;
}

/** How far the lip is lifted off the head's axis `d` behind the snout. */
function lift(t: number, d: number, side: Side): number {
  const meal = softMeal(t, d, side);
  if (d >= HINGE) return meal;
  const hinge = softMeal(t, HINGE, side);
  // The lips press in a little where they grip.
  const tip = Math.max(softMeal(t, 0, side) * 0.9, freeGape(t) * (side === 'top' ? 0.85 : 1));
  const both = smoothMax(hinge + (tip - hinge) * (1 - d / HINGE), meal * (0.9 + 0.1 * ramp(d, 0, HINGE)));
  // At the hinge the two are one, and the smoothed maximum of equals is a little over them: eased back so the lip runs on into the neck.
  return both * (1 - (1 - 2 ** -0.2) * ramp(d, HINGE * 0.4, HINGE));
}

/** From full width to a fine tip. */
const thin = (d: number): number => 1 - 0.975 * ramp(d / BODY_LEN, 0.56, 1.02) ** 0.9;
/** The head art's own depth `d` behind the snout, art units: the chin shallows towards its tip. */
const ownDepth = (d: number, side: Side): number => (side === 'top' ? SKULL : CHIN - 4.4 * (1 - ramp(d, 0, 40 * U)));

function depth(t: number, d: number, side: Side): number {
  const own = ownDepth(d, side);
  const meal = softMeal(t, d, side);
  const body = smoothMax((NECK_W / 2) * thin(d), meal + SKIN * Math.min(1, meal / 40));
  const w = ramp(d, BLEND.from, BLEND.to);
  return (lift(t, d, side) + own * U) * (1 - w) + body * w;
}

function jaw(t: number, side: Side, spine: readonly Pt[], normal: (i: number) => Pt, forward: Pt): readonly JawPoint[] {
  const own = (d: number): number => ownDepth(d, side) * U;
  const sign = side === 'top' ? 1 : -1;
  const at = (d: number): number => lift(t, d, side);
  const out: JawPoint[] = [];
  const end = (SNOUT_X + 24) * U;
  for (let d = end; d > HINGE; d -= STEP) {
    const i = Math.min(spine.length - 1, Math.round(d / STEP));
    const [p, n, h] = [spine[i]!, normal(i), at(d)];
    out.push({ d, lip: { x: p.x + n.x * h * sign, y: p.y + n.y * h * sign }, out: { x: n.x * sign, y: n.y * sign }, share: Math.max(0.12, (depth(t, d, side) - h) / own(d)) });
  }
  // Forward of the hinge the jaw keeps its length: it steps along its own curve.
  const [p0, n0] = [spine[0]!, normal(0)];
  let x = HINGE;
  for (let d = HINGE; d > -0.01; d -= JAW_STEP) {
    // The slope over a good stretch either side: bone doesn't kink.
    const [ahead, behind] = [Math.max(0, x - 60), x + 60];
    const slope = (at(ahead) - at(behind)) / (behind - ahead);
    const h = at(Math.max(0, x));
    const turn = Math.atan(slope) * (1 - ramp(d, HINGE * 0.72, HINGE));
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const normalOut = { x: n0.x * sign * c - forward.x * s, y: n0.y * sign * c - forward.y * s };
    const lip = { x: p0.x - forward.x * x + n0.x * h * sign, y: p0.y - forward.y * x + n0.y * h * sign };
    out.push({ d, lip, out: normalOut, share: Math.max(0.12, (depth(t, d, side) - at(d)) / own(d)) });
    x = Math.max(0, x - JAW_STEP * Math.cos(Math.atan(slope)));
  }
  return out;
}

export function rigAt(t: number): Rig {
  const [snout, tilt] = [snoutAt(t), tiltAt(t)];
  const spine = spineFrom(snout, tilt);
  // The way out of the back: up on the head's stretch of body (which lies to the right of the snout).
  const normal = (i: number): Pt => {
    const [a, b] = [spine[Math.max(0, i - 2)]!, spine[Math.min(spine.length - 1, i + 2)]!];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
  };
  const forward = { x: -Math.cos(tilt), y: -Math.sin(tilt) };
  const n = Math.min(spine.length, Math.floor(BODY_LEN / STEP));
  const body = Array.from({ length: n }, (_, i): Station => {
    const [d, p, u] = [i * STEP, spine[i]!, normal(i)];
    const [up, down] = [depth(t, d, 'top'), depth(t, d, 'bottom')];
    const stretch = Math.max(1, (up + down) / (NECK_W * thin(d)));
    return { d, p, top: { x: p.x + u.x * up, y: p.y + u.y * up }, bottom: { x: p.x - u.x * down, y: p.y - u.y * down }, stretch: d > BLEND.from ? stretch : 1 };
  });
  const upper = jaw(t, 'top', spine, normal, forward);
  const lower = jaw(t, 'bottom', spine, normal, forward);
  const [a, b] = [upper[upper.length - 1]!.lip, lower[lower.length - 1]!.lip];
  return { snout, forward, body, upper, lower, gape: Math.hypot(a.x - b.x, a.y - b.y) };
}
