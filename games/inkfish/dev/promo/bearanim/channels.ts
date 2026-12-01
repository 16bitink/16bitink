/**
 * The bear's pose as a flat record of numbers (eased between key poses by pose.ts, turned into bones by skeleton.ts).
 * Angles in radians, offsets in screen px.
 *
 * Body: root slide (rootX, rootY) and lean; the spine's lateral bend and its flex (+) / extension (-), split over
 * spine_low and chest; `chest` (the proud chest: extension, shoulders back); breathing.
 * Head: the neck's lateral tilt and its flex (+, head forward and down) / extension (-); the head's roll on the neck;
 * `up` (the face looking up: the head extended on the neck); `turn` (3/4 view).
 * Arms (l = screen-left, r = screen-right): `Raise` the humerus's elevation from hanging (out to the side and up,
 * thorax-relative; the scapula's share follows the scapulohumeral rhythm), `Fwd` its flexion forward, out of the
 * picture towards the viewer (so a raise can come up in front, in the scapular plane), `Elbow` flexion (0 straight .. 150 deg),
 * `Plane` the humerus's turn that picks where the flexion shows (0: in the picture, the forearm towards the head side;
 * PI/2: towards the viewer; PI: in the picture, towards the body), `Wrist`, which paw shows, and in front of the head.
 */

export const POSE_KEYS = [
  'rootX', 'rootY', 'lean', 'spineBend', 'spinePitch', 'chest', 'breath',
  'neckTilt', 'neckPitch', 'headRoll', 'up', 'turn',
  'gape', 'wide', 'smile', 'tongue', 'lid', 'blink', 'eyeOpen', 'lookX', 'lookY', 'brow', 'browTilt', 'glasses', 'gild',
  'earL', 'earR',
  'lRaise', 'lFwd', 'lElbow', 'lPlane', 'lWrist', 'lPalm', 'lGrip', 'lChin', 'lFront',
  'rRaise', 'rFwd', 'rElbow', 'rPlane', 'rWrist', 'rPalm', 'rGrip', 'rChin', 'rFront',
] as const;
export type PoseKey = (typeof POSE_KEYS)[number];
export type BearPose = Readonly<Record<PoseKey, number>>;
export type Side = 'l' | 'r';

/** Channels driven straight by the voice or a blink: they may snap from one frame to the next. */
export const SNAP_KEYS: ReadonlySet<PoseKey> = new Set(['gape', 'wide', 'blink']);

const DEG = Math.PI / 180;
export const deg = (d: number): number => d * DEG;

/** The anatomical limits of the channels (radians), roughly a brown bear's. */
export const LIMITS: Readonly<Partial<Record<PoseKey, readonly [number, number]>>> = {
  lRaise: [deg(-40), deg(180)], rRaise: [deg(-40), deg(180)],
  lFwd: [0, deg(80)], rFwd: [0, deg(80)],
  lElbow: [0, deg(150)], rElbow: [0, deg(150)],
  lPlane: [0, Math.PI], rPlane: [0, Math.PI],
  lWrist: [deg(-50), deg(50)], rWrist: [deg(-50), deg(50)],
  neckPitch: [deg(-35), deg(35)], neckTilt: [deg(-17), deg(17)], headRoll: [deg(-17), deg(17)],
  spinePitch: [deg(-12), deg(12)], spineBend: [deg(-12), deg(12)],
  earL: [deg(-34), deg(34)], earR: [deg(-34), deg(34)],
};

export const armKey = (side: Side, k: 'Raise' | 'Fwd' | 'Elbow' | 'Plane' | 'Wrist' | 'Palm' | 'Grip' | 'Chin' | 'Front'): PoseKey => `${side}${k}` as PoseKey;

/** A soft clamp: inside the range less `soft` it passes unchanged, beyond it eases into the limit (C1, never past). */
export function softLimit(v: number, lo: number, hi: number, soft = deg(6)): number {
  const s = Math.min(soft, (hi - lo) / 4);
  if (v > hi - s) return hi - s * Math.exp(-(v - (hi - s)) / s);
  if (v < lo + s) return lo + s * Math.exp(-(lo + s - v) / s);
  return v;
}

/** Every limited channel eased into its limits. */
export function limitPose(p: BearPose): BearPose {
  const out = { ...p } as Record<PoseKey, number>;
  for (const [k, [lo, hi]] of Object.entries(LIMITS) as [PoseKey, readonly [number, number]][]) {
    // the humerus's turn is a choice, not a strain: clamped hard
    out[k] = k === 'lPlane' || k === 'rPlane' ? Math.max(lo, Math.min(hi, p[k])) : softLimit(p[k], lo, hi);
  }
  return out;
}
