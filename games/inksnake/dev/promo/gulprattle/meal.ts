import { clamp01, curveAt, type Key, lerp, ramp } from '../short';
import type { Pt } from '../sprites';
import { pathAt, PERIOD } from '../gulphen/path';
import { HEAD_A, SW_LEN } from './profile';
import type { SwEye } from './swHead';
import { BITE_AT, GULP_AT, headU, HEAVES, KICK_AT, LOOK_UP_AT, LOOP_S, mealRim, NEXT_AT, RIM_0, seam, SPOT_AT, STRIKE_AT, thrashAt } from './story';

/**
 * The sidewinder in play: snout first, facing the kingsnake. What the
 * kingsnake has swallowed lies along the kingsnake's path, behind its lips;
 * the rest lies out in front on its own S-shaped track (TRACK, fixed to the
 * kingsnake's lips), so the meal's S-curved body and its rattle read in the
 * frame. Hauled in, it slides along that track. On the spine: the lifted
 * head, the yank of each heave running down it, a thrashing wave that grows
 * towards the tail (loop-periodic, so the seam matches), a crawl's wave.
 */
export interface SwPose {
  /** The path place of the lips its track starts from, and where the lips are along the sidewinder. */
  readonly tipU: number;
  readonly rim: number;
  /** How high its head is lifted off the ground, world units. */
  readonly lift: number;
  readonly eye: SwEye;
  /** The tail's last flick, 0 .. 1. */
  readonly curl: number;
  /** A crawl's sideways wave. */
  readonly wave: number;
  /** How hard it thrashes, 0 .. 1, and the clock its waves run on. */
  readonly thrash: number;
  readonly clock: number;
  /** Seconds since the start, for the heave ripples (or -1 for none). */
  readonly t: number;
  /** Where it disappears inside the kingsnake: only `a` past this is drawn. */
  readonly from: number;
  /** It fades in as it crawls into the wide shot. */
  readonly alpha: number;
}

const FRAME_ONE_LIFT = 10;

const kickAt = (t: number): number => (t > KICK_AT - 0.05 && t < KICK_AT + 0.45 ? Math.sin(((t - KICK_AT + 0.05) / 0.5) * Math.PI) : 0);

function swallowed(t: number): SwPose {
  const rim = mealRim(t);
  return {
    tipU: headU(t), rim, lift: FRAME_ONE_LIFT * (1 - ramp(t, 0.35, 1.3)), eye: t < BITE_AT + 0.2 ? 'wide' : 'glare',
    curl: kickAt(t), wave: 0, thrash: thrashAt(t), clock: t, t, from: rim - 340, alpha: 1,
  };
}

/** The next one crawling in along its track, snout first: how far out it still is. */
const SLIDE_IN: readonly Key[] = [
  { t: NEXT_AT, at: 1700, rate: -760 },
  { t: 10.3, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];

function next(t: number): SwPose {
  const c = curveAt(SLIDE_IN, t);
  const up = ramp(t, LOOK_UP_AT, LOOK_UP_AT + 0.22);
  const lift = lerp(lerp(0, 120, up), FRAME_ONE_LIFT, ramp(t, SPOT_AT, STRIKE_AT));
  return {
    tipU: PERIOD + RIM_0, rim: RIM_0 - Math.max(0, c.at), lift, eye: 'wide', curl: 0, wave: clamp01(-c.rate / 300),
    thrash: thrashAt(t), clock: t, t: -1, from: 0, alpha: ramp(t, NEXT_AT, NEXT_AT + 0.6),
  };
}

export function swAt(t: number): SwPose | null {
  if (t < GULP_AT - 0.02) return swallowed(t);
  return t >= NEXT_AT ? next(t) : null;
}

/** Only the tail and its rattle are left out of the mouth. */
export const onlyTailLeft = (t: number): boolean => t < GULP_AT && SW_LEN - mealRim(t) > 0 && SW_LEN - mealRim(t) < 260;

// ---------------------------------------------------------------- its track and spine

export interface SpinePoint extends Pt {
  readonly a: number;
}

const STEP = 4;
const LIFT_REACH = 380;
const CURL_LEN = 200;

/** The track's turn from the kingsnake's heading at `s` out from the lips: straight for the head, then down and round, then back (an S). */
const DEG = Math.PI / 180;
const turnAt = (s: number): number => -150 * DEG * ramp(s, 160, 900) + 45 * DEG * ramp(s, 960, 1250);
const TRACK_LEN = 3200;
/** The track in the lips' frame (x forward along the kingsnake's heading, y to its left), from s = 0. */
const TRACK: readonly { x: number; y: number; turn: number }[] = (() => {
  const out = [{ x: 0, y: 0, turn: 0 }];
  for (let s = STEP; s <= TRACK_LEN; s += STEP) {
    const q = out[out.length - 1]!;
    const a = turnAt(s - STEP / 2);
    out.push({ x: q.x + Math.cos(a) * STEP, y: q.y + Math.sin(a) * STEP, turn: turnAt(s) });
  }
  return out;
})();

/** A place `s` out along the track from lips at path place `tipU` (s < 0: back along the path, into the mouth). */
export function trackAt(tipU: number, s: number): { x: number; y: number; heading: number } {
  if (s <= 0) return pathAt(tipU + s);
  const tip = pathAt(tipU);
  const k = Math.min(TRACK.length - 1, s / STEP);
  const i = Math.floor(k);
  const [q0, q1] = [TRACK[i]!, TRACK[Math.min(TRACK.length - 1, i + 1)]!];
  const f = k - i;
  const lx = q0.x + (q1.x - q0.x) * f;
  const ly = q0.y + (q1.y - q0.y) * f;
  const [c, sn] = [Math.cos(tip.heading), Math.sin(tip.heading)];
  return { x: tip.x + lx * c - ly * sn, y: tip.y + lx * sn + ly * c, heading: tip.heading + q0.turn };
}

/** A heave's jolt running down the body from the mouth. */
function ripple(a: number, rim: number, t: number): number {
  if (t < 0) return 0;
  let v = 0;
  for (const h of HEAVES) {
    const s = (t - h - 0.05 - (a - rim) / 1400) / 0.6;
    if (s > 0 && s < 1) v += 16 * Math.sin(Math.PI * s) ** 2;
  }
  return v;
}

/** Thrashing: S-waves running down the body, nothing at the held head, most at the tail. 1.5 waves a second, so 18 a loop. */
const THRASH_W = 2 * Math.PI * 1.5;
function thrashWave(a: number, rim: number, p: SwPose): number {
  if (p.thrash <= 0) return 0;
  const reach = ramp(a - rim, 120, 700);
  return p.thrash * reach * (28 * Math.sin((a - rim) / 190 - THRASH_W * p.clock) + 8 * Math.sin((a - rim) / 110 - 2 * THRASH_W * p.clock + 1));
}

/** The spine from `p.from` (or the snout) to the rattle's tip, in world units. */
export function swSpine(p: SwPose): SpinePoint[] {
  const pts: SpinePoint[] = [];
  const start = Math.max(0, Math.floor(p.from / STEP) * STEP);
  const curlFrom = SW_LEN - CURL_LEN;
  // "Up on screen" for the lifted head, taken once from the lips' heading (per point it would flip where the body turns past vertical).
  const lips = pathAt(p.tipU).heading;
  const flip = Math.cos(lips) > 0 ? -1 : 1;
  for (let a = start; a <= SW_LEN; a += STEP) {
    if (p.curl > 0 && a > Math.max(curlFrom, p.rim) && pts.length > 1) {
      // The tail flicks up and over: each step turns a little more.
      const prev = pts[pts.length - 1]!;
      const before = pts[pts.length - 2]!;
      const dir = Math.atan2(prev.y - before.y, prev.x - before.x);
      const s = (a - curlFrom) / CURL_LEN;
      pts.push({ x: prev.x + Math.cos(dir - p.curl * 0.2 * s) * STEP, y: prev.y + Math.sin(dir - p.curl * 0.2 * s) * STEP, a });
      continue;
    }
    const b = trackAt(p.tipU, a - p.rim);
    const side = { x: -Math.sin(b.heading), y: Math.cos(b.heading) };
    const rise = p.lift * (1 - ramp(a, 0, LIFT_REACH)) ** 1.4 * flip;
    const sway = p.wave * 22 * Math.sin((a - p.rim) / 150) * ramp(a, 120, 400) - ripple(a, p.rim, p.t) + thrashWave(a, p.rim, p);
    const off = rise + sway;
    pts.push({ x: b.x + side.x * off, y: b.y + side.y * off, a });
  }
  return pts;
}

/** The head: where its origin sits and the way its snout points. */
export function swHead(spine: readonly SpinePoint[]): { at: Pt; angle: number } | null {
  const find = (a: number): SpinePoint | undefined => spine.find((q) => q.a >= a);
  const back = find(HEAD_A);
  const nose = spine[0];
  if (!back || !nose || nose.a > 8) return null;
  const mid = find(HEAD_A * 0.45) ?? nose;
  return { at: back, angle: Math.atan2(mid.y - back.y, mid.x - back.x) };
}

/** Where its "!" goes: above the head. */
export const alarmAnchor = (spine: readonly SpinePoint[]): Pt | null => {
  const h = swHead(spine);
  return h ? { x: h.at.x - 110, y: h.at.y - 185 } : null;
};

// ---------------------------------------------------------------- sand kicked up

export interface Grit {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly alpha: number;
}

const BURSTS = [...HEAVES.map((h, i) => ({ t: h + 0.06, u: 120 + i * 50, n: 6 })), { t: GULP_AT, u: 420, n: 10 }] as const;

function burstGrit(b: (typeof BURSTS)[number], i: number, t: number): Grit | null {
  const s = t - b.t;
  if (s < 0 || s > 0.9) return null;
  const k = i * 2.399 + b.t * 7;
  const vx = Math.cos(k) * (220 + (i % 3) * 90) - 60;
  const vy = -220 - (i % 2) * 120;
  const drag = (1 - Math.exp(-3 * s)) / 3;
  const p = pathAt(b.u);
  return {
    x: p.x + vx * drag,
    y: p.y + 60 + vy * drag + 260 * s * s,
    size: 0.6 + (i % 4) * 0.2,
    alpha: 1 - ramp(s, 0.55, 0.9),
  };
}

export function gritAt(t: number): readonly Grit[] {
  return BURSTS.flatMap((b) => Array.from({ length: b.n }, (_, i) => burstGrit(b, i, t))).filter((f): f is Grit => f !== null);
}

/** Its shadow on the ground, 0 .. 1 (it fades as the last of it goes in). */
export const swShadow = (t: number): number => (seam(t) >= 0 && t < GULP_AT ? 1 - ramp(mealRim(t), SW_LEN - 400, SW_LEN) : 1);
