/** Who is where at every moment. Pure numbers: no graphics, no memory of the last frame. */
import { byLips, spotOn, type Pose } from '../actors';
import type { Burst } from '../sparks';
import { clamp01, lerp, ramp, track, window01, type Key } from '../timing';
import { BEAT, LOOP_S } from './beats';

/** The story of the lantern fish and the player begins before the seam, so their time runs on past the end of the loop. */
const past = (t: number): number => (t < 5 ? t + LOOP_S : t);
const L = LOOP_S;
const SWALLOW_S = 0.09;

/** Mouth, opening and closing: a shut snap bounces a little. */
const snap = (t: number, at: number): number => (t < at ? 0 : 0.12 * Math.exp(-(t - at) * 9) * Math.abs(Math.sin((t - at) * 26)));
/** Swells for a moment after a meal. */
const chomp = (t: number, at: number): number => (t < at ? 0 : 0.1 * Math.exp(-(t - at) * 5) * Math.sin((t - at) * 17));

export function playerAt(t: number): Pose | null {
  if (t > BEAT.snap2 && t < L - 1.6) return null;
  const u = past(t);
  const after = u - L;
  const x = track([[L - 1.9, -6], [L - 1.05, -0.3], [L - 0.6, -0.2], [L, 0.35], [L + BEAT.snap1, 0.95], [L + 0.9, 2.2], [L + 1.7, 9], [L + 2.4, 15.6], [L + BEAT.snap2, 17.6]], u);
  const y = track([[L - 1.6, 0], [L - 0.9, 0.5], [L, 0.72], [L + BEAT.snap1, 0.95], [L + 0.9, 1.1], [L + 1.4, 1.9], [L + 2, 0.9], [L + 2.6, 1.1], [L + 3, 1]], u);
  const gripped = ramp(t, BEAT.grip2, BEAT.grip2 + 0.08) * (t < 5 ? 1 : 0);
  const gape = track([[L - 1.6, 0.3], [L - 1, 1.1], [L - 0.4, 1.4], [L, 1.36], [L + BEAT.snap1 - 0.09, 1.3], [L + BEAT.snap1, 0]], u) + snap(after, BEAT.snap1);
  const pose = byLips({ x, y, z: 0.55 }, {
    // Squeezed between the hunter's jaws, its fins fold.
    size: (1.2 + 0.14 * ramp(after, BEAT.snap1, BEAT.snap1 + 0.4)) * (1 - 0.3 * ramp(after, BEAT.grip2 - 0.12, BEAT.grip2 + 0.12)),
    yaw: track([[L - 0.9, -0.3], [L, -0.45], [L + 0.6, -0.55], [L + 1.2, -0.3]], u),
    pitch: track([[L - 1.3, 0.05], [L, 0.26], [L + 0.5, 0.2], [L + 1.1, 0.42], [L + 1.7, -0.12], [L + 2.3, 0.08]], u) + gripped * 0.16 * Math.sin(t * 34),
    // A proud wiggle.
    roll: 0.55 * Math.sin((after - 0.8) * 9) * window01(after, 0.8, 1.9, 0.3),
    gape: gape + gripped * 0.55,
    swim: u * 11,
    beat: 0.22 + gripped * 0.14,
    glow: 1.1 + 1.3 * Math.exp(-Math.max(0, after - BEAT.snap1) * 2.2) * (after > BEAT.snap1 ? 1 : 0),
    lamp: 1.1,
    stretch: chomp(after, BEAT.snap1),
  });
  return t < 5 ? swallowed(pose, hunterAt(t), t, BEAT.snap2) : pose;
}

/** Prey is pulled down the throat within a moment, and is gone when the jaws meet. */
function swallowed(prey: Pose, eater: Pose | null, t: number, at: number, shrink = 0.6): Pose | null {
  if (t >= at) return null;
  const k = clamp01((t - at + SWALLOW_S) / SWALLOW_S);
  if (!eater || k === 0) return prey;
  const throat = spotOn(eater, 1.2, -0.1);
  return { ...prey, x: lerp(prey.x, throat.x, k), y: lerp(prey.y, throat.y, k), z: lerp(prey.z ?? 0, throat.z, k), size: prey.size * (1 - shrink * k) };
}

/** The lantern fish of frame 1: it swims along, meets the open mouth, spins round, too late. */
export function lanternAt(t: number): Pose | null {
  if (t >= BEAT.snap1 && t < BEAT.engulf) return null;
  const u = past(t);
  const turn = ramp(u, BEAT.spot, BEAT.spot + 0.38);
  const caught = ramp(u, L - 0.4, L - 0.2);
  const pose: Pose = {
    x: track([[8, 8], [9.3, 4.6], [L - 2, 3.1], [L - 1.2, 2.1], [L - 0.8, 1.6], [L - 0.4, 1.1], [L, 0.3], [L + BEAT.snap1, 0.88]], u),
    y: track([[8, 1.8], [9.3, 1.1], [L - 2, 1.05], [L - 1, 0.55], [L, 0.52], [L + BEAT.snap1, 0.78]], u) + caught * 0.03 * Math.sin(u * 40),
    z: track([[9.5, 2], [L - 1, 0.9], [L - 0.4, 0.75], [L, 0.55], [L + BEAT.snap1, 0.42]], u),
    size: 0.38,
    yaw: Math.PI + 0.3 + (Math.PI - 1.0) * turn,
    pitch: track([[L - 1, 0], [L, 0.14]], u) + caught * 0.12 * Math.sin(u * 36),
    swim: u * 13 + turn * 6 + Math.max(0, u - L + 0.4) * 24,
    // Held tight, it wriggles as a whole and its tail stays between the lips.
    beat: (0.2 + 0.2 * turn) * (1 - 0.8 * caught),
    glow: 1.5,
    lamp: 1.3,
  };
  return t < 5 ? swallowed(pose, playerAt(t), t, BEAT.snap1, 0.85) : pose;
}

interface Friend { readonly path: readonly Key[]; readonly y: number; readonly z: number; readonly size: number; readonly seed: number }
/** The rest of the school. They leave to the right when the mouth shows up. */
export const FRIENDS: readonly Friend[] = [
  { path: [[8, 5], [9.3, 2.6], [L - 0.9, 0.8], [L - 0.3, 2.4], [L + 0.9, 12]], y: 1.9, z: -1.6, size: 0.42, seed: 1 },
  { path: [[8, 1], [9.3, -0.6], [L - 1.5, -4], [L + 0.9, -9]], y: -0.7, z: -2.4, size: 0.4, seed: 2 },
  { path: [[8, 11], [9.3, 7], [L - 0.9, 4.6], [L - 0.4, 5], [L + 0.9, 14]], y: -1, z: -1.2, size: 0.46, seed: 3 },
  { path: [[8, -2], [9.3, -2.6], [L - 1.2, -4.4], [L + 0.9, -9]], y: 2, z: -3.4, size: 0.36, seed: 4 },
  { path: [[8, 8], [9.3, 5.4], [L - 0.9, 3], [L - 0.4, 3.6], [L + 0.9, 13]], y: -1.2, z: -3, size: 0.36, seed: 5 },
];
export function friendAt({ path, y, z, size, seed }: Friend, t: number): Pose | null {
  if (t > 1 && t < BEAT.engulf) return null;
  const u = past(t);
  const flees = seed === 4 || seed === 2 ? 0 : ramp(u, L - 0.85, L - 0.45);
  return { x: track(path, u), y: y + 0.25 * Math.sin(u * 1.3 + seed * 2), z, size, yaw: Math.PI + 0.25 + (Math.PI - 0.5) * flees, pitch: 0.12 * Math.sin(u * 1.3 + seed), swim: u * 11 + seed + flees * 5, beat: 0.2, glow: 1.4, lamp: 1.1 };
}

export function hunterAt(t: number): Pose | null {
  if (t < 0.9 || t >= BEAT.snap3) return null;
  const lips = {
    x: track([[0.9, -5], [1.6, 4.6], [2.1, 9], [2.4, 13.2], [BEAT.grip2, 15.9], [2.92, 17], [BEAT.snap2, 17.7], [3.6, 18.6], [4.5, 18.6], [5, 24], [5.7, 41], [6.1, 43], [6.7, 43]], t),
    y: track([[0.9, 3.4], [1.8, 1.9], [BEAT.grip2, 1.15], [3.6, 1.3], [4.5, 0.6], [5.1, -4], [5.7, -10], [5.95, -7], [6.35, -2], [6.7, 0.5]], t),
    z: track([[0.9, -15], [1.7, -10], [2.1, -5], [2.4, -0.2], [BEAT.grip2, 0.6], [3.6, 0.8], [4.6, 0.8], [5.4, 0]], t),
  };
  const scared = ramp(t, 5.72, 5.95);
  const pose = byLips(lips, {
    size: 2.7,
    yaw: track([[1.4, -0.12], [2.5, -0.38], [BEAT.proud, -0.42], [BEAT.proud + 0.5, -1.02], [4.4, -1.02], [4.8, -0.25]], t),
    pitch: track([[0.9, -0.16], [2.4, -0.05], [3, 0.1], [3.5, 0], [4, 0.1], [4.5, 0], [4.8, -0.32], [5.55, -0.2], [5.95, 1.25]], t) + scared * 0.09 * Math.sin(t * 38),
    gape: track([[1.7, 0], [2.2, 1.12], [BEAT.grip2, 1.05], [BEAT.grip2 + 0.08, 0.72], [BEAT.snap2 - 0.05, 0.85], [BEAT.snap2, 0], [3.6, 0], [3.9, 0.34], [4.35, 0.34], [4.55, 0], [5.75, 0], [5.95, 0.7]], t) + snap(t, BEAT.snap2),
    swim: t * 9 + scared * (t - 5.7) * 16,
    beat: 0.2 + scared * 0.16,
    glow: 1.25 + 0.9 * ramp(t, BEAT.proud, 3.9) * (1 - ramp(t, 4.3, 4.7)) + 0.4 * ramp(t, BEAT.dark, 5.2),
    lamp: 0.9,
    stretch: chomp(t, BEAT.snap2),
  });
  return swallowed(pose, giantAt(t), t, BEAT.snap3);
}

/** The camera's place while the giant is there. The giant ends with its open mouth round it. */
export const LENS = { x: 42, y: -8.5, z: 47 } as const;
export function giantAt(t: number): Pose | null {
  if (t < BEAT.rise - 0.4 || t > BEAT.engulf) return null;
  const lips = {
    x: track([[5.2, 44], [6.4, 44], [6.9, 43.5], [7.45, LENS.x + 1], [7.75, LENS.x + 1.2], [8, LENS.x]], t),
    y: track([[4.9, -46], [5.7, -30], [6.1, -18], [BEAT.grip3, -7.5], [BEAT.snap3, -2.5], [6.95, -1.8], [7.45, -6], [7.8, LENS.y - 0.6], [8.1, LENS.y - 2.6]], t),
    z: track([[6.8, 0], [7.4, 12], [7.65, 14], [7.9, 34], [8.1, 60]], t),
  };
  return byLips(lips, {
    size: 9,
    yaw: track([[6.8, -0.2], [7.45, -1.2], [7.75, -1.28], [8, -1.5]], t),
    pitch: track([[6.8, 1.33], [7.45, 0.2], [7.75, 0.14], [8, 0]], t),
    gape: track([[5.3, 0.2], [6, 1.45], [BEAT.grip3, 1.4], [BEAT.snap3 - 0.12, 1.15], [BEAT.snap3, 0], [7.15, 0], [7.6, 1.7]], t) + snap(t, BEAT.snap3) * 0.7,
    swim: t * 4,
    beat: 0.16,
    glow: 2,
    lamp: 1,
    stretch: chomp(t, BEAT.snap3) * 0.5,
  });
}

const LIME = ['#a8ff3c', '#e8ff7a', '#5fffa8'] as const;
const VIOLET = ['#ff3fd0', '#35e8ff', '#a06bff'] as const;
const FIRE = ['#ff6a1c', '#ffb347', '#ff3a1c'] as const;
export const BURSTS: readonly Burst[] = [
  { at: BEAT.snap1, x: 1, y: 0.6, z: 1.3, count: 70, speed: 7, colors: LIME },
  { at: BEAT.snap1 + 0.02, x: 1, y: 0.6, z: 1.3, count: 26, speed: 2.6, colors: LIME, size: 1.5, life: 1.3 },
  { at: BEAT.grip2, x: 15.8, y: 1, z: 1.8, count: 30, speed: 6, colors: VIOLET, size: 1.3, life: 0.6 },
  { at: BEAT.snap2, x: 18, y: 0.9, z: 2.6, count: 130, speed: 14, colors: VIOLET, size: 1.9, life: 1.1 },
  { at: BEAT.grip3, x: 43, y: -9, z: 5, count: 40, speed: 16, colors: FIRE, size: 3, life: 0.6 },
  { at: BEAT.snap3, x: 43, y: -4, z: 6, count: 190, speed: 36, colors: FIRE, size: 4.6, life: 1.2 },
];
