import { clamp01, ramp, window01 } from '../short';
import { monitorWidth } from './monitorShape';

/**
 * "How Did That Fit A Whole Monitor Lizard?!": a reticulated python swallows a
 * water monitor, far thicker than its own neck, on a Southeast Asian
 * riverbank, seen from above like the game itself. No voice; the python's
 * head stays put, the lizard is pulled in head first in four slow heaves, the
 * long thick tail last; then a long lumpy bulge, shoulders and hips, travels
 * back along the body, up round the bend and down the right of the frame.
 *
 *   0     frame 1: jaws wide, the lizard's nose at the lips, "fits or not?"
 *   0.8   heave 1 (head, neck) .. 6.5 heave 4 (shoulders, belly, hips)
 *   7.2   the tail is slurped in, faster and faster
 *   10.4  GULP: the jaws shut, "how did THAT fit" with the bulge in the middle of the frame
 *   11    the bulge starts back along the body; 13 the fact; 18.6 it has left the frame
 *   19.5  the next monitor walks in; 21 it faces the python, which gapes: frame 1 again.
 */
export const LOOP_S = 22.5;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

/** Each heave: starts, ends, and how many art units of lizard it pulls in. */
export const HEAVES: readonly (readonly [number, number, number])[] = [
  [0.8, 1.7, 20], [2.4, 3.3, 20], [4.0, 4.9, 20], [5.6, 6.5, 18],
];
export const SLURP: readonly [number, number, number] = [7.2, 10.4, 50];
export const GULP_AT = 10.4;
export const TRAVEL: readonly [number, number] = [10.6, 18.6];
export const ENTER: readonly [number, number] = [19.5, 21.0];
export const OPEN_AT = 21.5;

/** Lizard art units from its nose to its tail tip, and the units pulled in by the end (the tail's tip slips past the back of the mouth). */
export const MON_LEN = 116;
export const PULLED = HEAVES.reduce((s, h) => s + h[2], 0) + SLURP[2];
/** The nose reaches the lips' plane after this much (see python.ts for the geometry). */
export const NOSE_IN = 1.7;

/** How far the lizard has been pulled towards the python, art units (0 on frame 1). */
export function pulled(t: number): number {
  if (t >= ENTER[0]) return 0;
  let m = 0;
  for (const [a, b, d] of HEAVES) m += d * ramp(t, a, b);
  const [s0, s1, d] = SLURP;
  m += d * clamp01((t - s0) / (s1 - s0)) ** 1.7;
  return m;
}

/** The part of the lizard inside the python, art units from the nose. */
export const inside = (t: number): number => Math.min(MON_LEN, Math.max(0, pulled(t) - NOSE_IN));

/** How far the bulge has travelled back along the body, px. */
export const TRAVEL_PX = 2100;
export const travelled = (t: number): number => TRAVEL_PX * ramp(t, TRAVEL[0], TRAVEL[1]);

export type HeadPose = 'shut' | 'open' | 'strike';
export function headPose(t: number): HeadPose {
  if (t < GULP_AT - 0.1) return 'open';
  if (t < GULP_AT + 0.15) return 'strike';
  if (t < ENTER[1]) return 'shut';
  if (t < OPEN_AT) return 'strike';
  return 'open';
}

/** Head units (python art) the lizard's body needs across the mouth: its half-width as drawn there, over the head's scale. */
export const RATIO = 8.2 * 1.25 / 3.4;

/**
 * The jaws stretch across to take the broad body going by (the skull's
 * joints give, and the head is drawn wider to show it): 1 when nothing wide
 * is at the lips, up to about 1.7 over the shoulders and hips.
 */
export function gape(t: number): number {
  if (headPose(t) !== 'open') return 1;
  const a = pulled(t) - NOSE_IN;
  const half = (monitorWidth(Math.max(0, a)) / 2) * RATIO;
  return Math.max(1, (0.95 * half) / 21);
}

/** The head's lunge forward with each heave (px along its facing), and a slight pull back between. */
export function lunge(t: number): number {
  let x = 0;
  for (const [a, b] of HEAVES) x += 14 * Math.sin(Math.PI * clamp01((t - a) / (b - a))) ** 2;
  const [s0, s1] = SLURP;
  if (t > s0 && t < s1) x += 6 * Math.sin((t - s0) * 14) * ramp(t, s0, s0 + 0.5);
  return x;
}

/** Tongue flicks, 0 .. 1 .. 0. */
export function tongue(t: number): number {
  for (const s of [11.4, 12.9, 14.4, 16.0, 17.6]) if (t >= s && t < s + 0.26) return Math.sin(((t - s) / 0.26) * Math.PI);
  return 0;
}

export type MonitorPose = 'walk0' | 'walk1' | 'run0' | 'run1' | 'bite';
/** Hissing on frame 1, struggling through the first heaves, then dragged limp; walking in at the end. */
export function monitorPose(t: number): MonitorPose {
  const flip = (rate: number): 0 | 1 => (Math.floor(t * rate) % 2 === 0 ? 0 : 1);
  if (t >= ENTER[0] && t < ENTER[1]) return flip(5) === 0 ? 'walk0' : 'walk1';
  if (t >= ENTER[1] || t < 1.7) return 'bite';
  if (t < 4.9) return flip(7) === 0 ? 'run0' : 'run1';
  if (t < 7.2) return flip(3) === 0 ? 'walk0' : 'walk1';
  return 'walk0';
}

/** The lizard's sideways thrash, px: big at the start, tiring as it goes. 1.5 s divides the loop, so it matches over the seam. */
export function thrash(t: number): number {
  const fresh = t >= ENTER[0] ? 1 : 1 - ramp(t, 0.7, 7);
  const walking = t >= ENTER[0] && t < ENTER[1] ? 0 : 1;
  const amp = (8 + 20 * fresh) * walking;
  return amp * Math.sin((2 * Math.PI * t) / 0.75);
}

/** Which way the lizard is turned (radians off straight at the python): the thrash twists it. */
export const twist = (t: number): number => thrash(t) * 0.0016;

/** The next lizard's walk-in: px it still has to go, 0 once it's there (and from frame 1 on). */
export function arriveGap(t: number): number {
  if (t < ENTER[0]) return 0;
  return 900 * (1 - ramp(t, ENTER[0], ENTER[1]));
}
export const lizardHere = (t: number): boolean => t < GULP_AT + 0.05 || t >= ENTER[0];

export function shake(t: number): { readonly x: number; readonly y: number } {
  const jolts = [...HEAVES.map(([, b]) => ({ at: b - 0.12, amp: 8 })), { at: GULP_AT, amp: 22 }];
  let x = 0;
  let y = 0;
  for (const j of jolts) {
    const s = t - j.at;
    if (s < 0 || s > 0.3) continue;
    const a = j.amp * (1 - s / 0.3) ** 2;
    x += a * Math.sin(s * 120);
    y += a * 0.7 * Math.cos(s * 150);
  }
  return { x, y };
}
