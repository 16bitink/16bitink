import { faceAt, type MouthKey, type SpeechWord } from '../devstory/lipsync';
import { clamp01, smooth } from '../short';
import { pt, rotate, type Pt } from '../bearanim/geom';
import { deg, limitPose, POSE_KEYS, type BearPose, type PoseKey, type Side } from '../bearanim/channels';
import { armJoints, boneOf, elevation, reachFor, solveBear, UPPER_ARM, type ArmGoal } from '../bearanim/skeleton';
import { blinkAt, blinkTimes, easeBig, lerpPose } from '../bearanim/pose';
import { FISH_UNITS } from '../bearanim/fishFace';
import { BEAR_BASE, BEAR_X, bounceAt, GIFT, HEAP, HOLD, HUG, LOOP_S, ORNAMENT, ORNAMENT_GRAB_AT, POOF_TIMES, shakeAt, wrap, type Place } from './story';

/**
 * The bear's acting for the Christmas sequel, on bearanim's skeleton and joint channels: key poses reached by IK once
 * (bearanim/skeleton.ts's reachFor), eased in joint space between them with the arms on natural arcs (elbows tuck,
 * arms swing forward on the way), then life on top: breathing, blinks, the voice on his jaw, the bounce on
 * "CHRISTMAS!", the jolt at each poof, the wet-dog shake. Every pose is eased into the joint limits.
 */

export type XKey = 'hold' | 'excited' | 'open' | 'wish' | 'buried' | 'notme' | 'present' | 'socks' | 'toss' | 'hug' | 'proud' | 'pluck' | 'carry';

const BASE: BearPose = {
  rootX: 0, rootY: 0, lean: 0, spineBend: 0, spinePitch: 0, chest: 0, breath: 0,
  neckTilt: 0, neckPitch: 0, headRoll: 0, up: 0, turn: 0.3,
  gape: 0, wide: 0.5, smile: 0.4, tongue: 0, lid: 0.12, blink: 0, eyeOpen: 1, lookX: 0, lookY: 0, brow: 0.2, browTilt: 0, glasses: 0, gild: 0,
  earL: 0, earR: 0,
  lRaise: 0, lFwd: 0, lElbow: 0, lPlane: Math.PI, lWrist: 0, lPalm: 0, lGrip: 0, lChin: 0, lFront: 0,
  rRaise: 0, rFwd: 0, rElbow: 0, rPlane: Math.PI, rWrist: 0, rPalm: 0, rGrip: 0, rChin: 0, rFront: 0,
};

/** The neck's flex that sinks the head's centre `drop` px (bearanim's). */
const neckFor = (drop: number): number => Math.acos(Math.cos(deg(66)) * (1 - drop / 160)) - deg(66);

type Face = Partial<Record<PoseKey, number>>;
function key(face: Face, l: ArmGoal, r: ArmGoal): BearPose {
  const body = { ...BASE, ...face };
  const withL = { ...body, ...reachFor(body, 'l', l) };
  return limitPose({ ...withL, ...reachFor(withL, 'r', r) });
}

const HANG_L: ArmGoal = { at: pt(-322, 52), pa: 1.75, palm: 0, front: 0 };
const HANG_R: ArmGoal = { at: pt(330, 52), pa: 1.4, palm: 0, front: 0 };

/** A point on a fish place (fish units, facing left) in bear space. */
export function onFish(place: Place, local: Pt): Pt {
  const k = place.width / FISH_UNITS;
  const r = rotate(pt(local.x * k, local.y * k), place.rot);
  return pt(place.x - BEAR_X + r.x, place.y - BEAR_BASE + r.y);
}
/** Holding it up: the left paw under the front of its belly, the right at its tail root, gripping. */
export const HOLD_PAWS = { l: onFish(HOLD, pt(-90, 150)), r: onFish(HOLD, pt(185, 95)) } as const;

/** Where he plucks the ornament (its belly), in bear space. */
export const ORNAMENT_PIVOT = pt(ORNAMENT_GRAB_AT.x - BEAR_X, ORNAMENT_GRAB_AT.y - BEAR_BASE);

const WISH_L: ArmGoal = { at: pt(-420, -985), pa: -2.0, palm: 1, front: 0, fwd: 0.75 };
const WISH_R: ArmGoal = { at: pt(446, -990), pa: -1.15, palm: 1, front: 0, fwd: 0.75 };

export const KEY_POSES: Readonly<Record<XKey, BearPose>> = {
  hold: key(
    { neckPitch: neckFor(6), headRoll: 0.03, turn: 0.26, gape: 0.2, wide: 0.85, smile: 1, lid: 0, eyeOpen: 1.1, lookX: -0.35, lookY: 0.55, brow: 0.62, browTilt: 0.05, earL: 0.08, earR: 0.08 },
    { at: HOLD_PAWS.l, pa: -0.9, palm: 0, front: 1, bendWrist: true, fwd: 0.35 },
    { at: HOLD_PAWS.r, pa: -2.2, palm: 0, front: 1, bendWrist: true, fwd: 0.2 },
  ),
  excited: key(
    { neckPitch: neckFor(-6), up: 0.1, turn: 0.3, gape: 0.38, wide: 0.9, smile: 1, lid: 0, eyeOpen: 1.24, lookX: 0, lookY: -0.05, brow: 1, browTilt: -0.1, earL: 0.2, earR: 0.2 },
    { at: HOLD_PAWS.l, pa: -0.9, palm: 0, front: 1, bendWrist: true, fwd: 0.35 },
    { at: HOLD_PAWS.r, pa: -2.2, palm: 0, front: 1, bendWrist: true, fwd: 0.2 },
  ),
  open: key(
    { neckPitch: neckFor(-4), up: 0.12, turn: 0.34, smile: 0.9, lid: 0.04, eyeOpen: 1.1, lookX: -0.8, lookY: -0.75, brow: 0.7, browTilt: -0.15 },
    { at: pt(-170, -430), pa: -2.3, palm: 1, front: 1 },
    { at: pt(190, -430), pa: -0.85, palm: 1, front: 1 },
  ),
  wish: key(
    { neckPitch: neckFor(-12), up: 0.18, turn: 0.3, gape: 0.15, smile: 1, lid: 0, eyeOpen: 1.16, lookX: 0.15, lookY: -0.8, brow: 0.95, browTilt: -0.25 },
    WISH_L,
    WISH_R,
  ),
  buried: key(
    { neckPitch: neckFor(26), headRoll: -0.05, turn: 0.28, smile: -0.55, lid: 0.72, eyeOpen: 0.92, lookX: 0, lookY: 0.2, brow: 0.15, browTilt: 0.75, earL: -0.25, earR: -0.25 },
    HANG_L,
    HANG_R,
  ),
  notme: key(
    { neckPitch: neckFor(-4), headRoll: 0.06, turn: 0.34, smile: -0.75, lid: 0.12, eyeOpen: 1.12, lookX: -0.8, lookY: -0.55, brow: 0.3, browTilt: 1, earL: -0.15, earR: -0.15 },
    { at: pt(-345, -600), pa: -2.5, palm: 1, front: 0, fwd: 0.35 },
    { at: pt(355, -600), pa: -0.65, palm: 1, front: 0, fwd: 0.35 },
  ),
  present: key(
    { neckPitch: neckFor(2), headRoll: 0.1, turn: 0.32, gape: 0.05, smile: 0.75, lid: 0, eyeOpen: 1.16, lookX: 0.35, lookY: -0.8, brow: 0.95, browTilt: -0.75 },
    { at: pt(-66, -470), pa: -1.85, palm: 1, front: 1 },
    { at: pt(84, -470), pa: -1.3, palm: 1, front: 1 },
  ),
  socks: key(
    { neckPitch: neckFor(0), headRoll: 0.07, turn: 0.36, smile: -0.7, lid: 0.42, eyeOpen: 1, lookX: 0.75, lookY: -0.55, brow: 0.35, browTilt: -0.7, earL: -0.2, earR: -0.2 },
    { at: pt(-60, -470), pa: -1.85, palm: 1, front: 1 },
    { at: pt(330, -1000), pa: -1.3, palm: 0, grip: 1, front: 0, fwd: 0.75 },
  ),
  toss: key(
    { neckPitch: neckFor(-6), up: 0.1, turn: 0.4, gape: 0.2, smile: 0.85, lid: 0, eyeOpen: 1.18, lookX: -0.9, lookY: -0.6, brow: 0.8, browTilt: -0.1 },
    WISH_L,
    { at: pt(470, -1010), pa: -1.0, palm: 1, front: 0, fwd: 0.6 },
  ),
  hug: key(
    { neckPitch: neckFor(30), headRoll: -0.14, neckTilt: -0.06, turn: 0.22, smile: 1, lid: 0.86, eyeOpen: 1, lookX: -0.2, lookY: 0.6, brow: 0.55, browTilt: -0.35, earL: -0.08, earR: -0.08 },
    { at: onFish(HUG, pt(210, 30)), pa: -0.35, palm: 0, front: 1, bendWrist: true, fwd: 0.4 },
    { at: onFish(HUG, pt(-10, 85)), pa: -2.7, palm: 0, front: 1, bendWrist: true, fwd: 0.4 },
  ),
  proud: key(
    { neckPitch: neckFor(-4), headRoll: -0.06, turn: 0.18, smile: 0.95, gape: 0.06, lid: 0.08, eyeOpen: 1.06, lookX: -0.95, lookY: -0.45, brow: 0.6, browTilt: -0.1 },
    HANG_L,
    HANG_R,
  ),
  pluck: key(
    { neckPitch: neckFor(-8), headRoll: -0.08, turn: 0.14, smile: 0.9, lid: 0.04, eyeOpen: 1.1, lookX: -1, lookY: -0.6, brow: 0.7, browTilt: -0.1 },
    { at: ORNAMENT_PIVOT, pa: -2.5, palm: 0, grip: 1, front: 1, fwd: 0.25, bend: -1 },
    HANG_R,
  ),
  carry: key(
    { neckPitch: neckFor(-2), headRoll: -0.04, turn: 0.2, smile: 1, gape: 0.1, lid: 0, eyeOpen: 1.1, lookX: -0.7, lookY: 0.1, brow: 0.7, browTilt: -0.1 },
    { at: pt(-150, -760), pa: -1.9, palm: 0, grip: 1, front: 1, fwd: 0.3 },
    HANG_R,
  ),
};

/** Pose changes: [from, key]. Changes at a poof sit under its smoke. */
export const TRACK: readonly (readonly [number, XKey])[] = [
  [0, 'hold'], [4.3, 'excited'], [6.98, 'open'], [8.5, 'wish'], [HEAP.land - 0.06, 'buried'], [11.3, 'notme'], [12.95, 'present'],
  [GIFT.pop + 0.02, 'socks'], [GIFT.toss - 0.24, 'toss'], [16.98, 'hug'], [19.82, 'proud'], [22.26, 'pluck'], [ORNAMENT.grabAt + 0.02, 'carry'], [23.28, 'hold'],
];

type Ease = 'smooth' | 'big';
interface ArmPath {
  readonly tuck?: number;
  readonly fwd?: number;
  readonly plane?: readonly [number, number];
}
interface Move {
  readonly d: number;
  readonly ease: Ease;
  readonly l?: ArmPath;
  readonly r?: ArmPath;
}
export const MOVE: Readonly<Record<XKey, Move>> = {
  hold: { d: 0.42, ease: 'smooth', l: { tuck: 0.4, fwd: 0.4, plane: [0.2, 0.8] }, r: { tuck: 0.4, fwd: 0.4 } },
  carry: { d: 0.36, ease: 'smooth', l: { tuck: 0.5, fwd: 0.4, plane: [0.1, 0.6] } },
  excited: { d: 0.3, ease: 'smooth' },
  open: { d: 0.55, ease: 'smooth', l: { fwd: 0.3 }, r: { fwd: 0.3 } },
  wish: { d: 0.8, ease: 'big', l: { tuck: 0.9, fwd: 0.9, plane: [0.05, 0.85] }, r: { tuck: 0.6, fwd: 0.9, plane: [0.05, 0.8] } },
  buried: { d: 0.28, ease: 'smooth', l: { fwd: 0.3, plane: [0.1, 0.7] }, r: { fwd: 0.3, plane: [0.1, 0.7] } },
  notme: { d: 0.62, ease: 'big', l: { tuck: 0.6, fwd: 0.5, plane: [0.2, 0.8] }, r: { tuck: 0.6, fwd: 0.5, plane: [0.2, 0.8] } },
  present: { d: 0.6, ease: 'smooth', l: { tuck: 0.5, fwd: 0.6, plane: [0.2, 0.8] }, r: { tuck: 0.6, fwd: 0.8, plane: [0.25, 0.8] } },
  socks: { d: 0.45, ease: 'big', r: { tuck: 0.6, fwd: 0.7, plane: [0.15, 0.8] } },
  toss: { d: 0.44, ease: 'smooth', l: { fwd: 0.4, plane: [0.05, 0.6] }, r: { fwd: 0.3 } },
  hug: { d: 0.58, ease: 'smooth', l: { tuck: 0.6, fwd: 0.7, plane: [0.2, 0.75] }, r: { tuck: 0.6, fwd: 0.7, plane: [0.2, 0.75] } },
  proud: { d: 0.5, ease: 'smooth', l: { fwd: 0.4 }, r: { fwd: 0.4 } },
  pluck: { d: 0.6, ease: 'smooth', l: { tuck: 0.3, fwd: 0.9, plane: [0.05, 0.9] } },
};

const easeOf = (e: Ease): ((u: number) => number) => (e === 'big' ? easeBig : smooth);
const bumpOf = (u: number): number => Math.sin(Math.PI * clamp01(u)) ** 2;

function armBetween(out: Record<PoseKey, number>, a: BearPose, b: BearPose, side: Side, u: number, e: number, path: ArmPath = {}): void {
  const k = (name: string): PoseKey => `${side}${name}` as PoseKey;
  for (const n of ['Raise', 'Fwd', 'Elbow', 'Wrist', 'Front']) out[k(n)] = a[k(n)] + (b[k(n)] - a[k(n)]) * e;
  const swap = smooth(clamp01((u - 0.35) / 0.35));
  for (const n of ['Palm', 'Grip', 'Chin']) out[k(n)] = a[k(n)] + (b[k(n)] - a[k(n)]) * swap;
  const [p0, p1] = path.plane ?? [0, 1];
  out[k('Plane')] = a[k('Plane')] + (b[k('Plane')] - a[k('Plane')]) * smooth(clamp01((u - p0) / (p1 - p0)));
  const bump = bumpOf(u);
  out[k('Elbow')] += (path.tuck ?? 0) * bump;
  out[k('Fwd')] += (path.fwd ?? 0) * bump;
}

/** The track's pose at t, eased from the previous key, and how much of each key it holds. */
export function trackAt(time: number): { readonly pose: BearPose; readonly key: XKey; readonly weight: (k: XKey) => number } {
  const t = wrap(time);
  let i = 0;
  while (i < TRACK.length - 1 && t >= TRACK[i + 1]![0]) i++;
  const [at, k] = TRACK[i]!;
  const prev = TRACK[i === 0 ? TRACK.length - 1 : i - 1]![1];
  const m = MOVE[k];
  const u = i === 0 ? 1 : clamp01((t - at) / m.d);
  const e = u >= 1 ? 1 : easeOf(m.ease)(u);
  const a = KEY_POSES[prev];
  const b = KEY_POSES[k];
  const out = { ...lerpPose(a, b, e) } as Record<PoseKey, number>;
  armBetween(out, a, b, 'l', u, e, m.l);
  armBetween(out, a, b, 'r', u, e, m.r);
  const share = clamp01(e);
  return { pose: out, key: k, weight: (q) => (q === k ? share : 0) + (q === prev ? 1 - share : 0) };
}

// ------------------------------------------------------------------ life on top

const BEAR_BLINKS = blinkTimes(5, LOOP_S);

/** A bump 0..1..0 centred on c, `half` wide each side. */
const bump = (t: number, c: number, half: number): number => {
  const u = Math.abs(t - c) / half;
  return u >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * u);
};

const MOUTH: Readonly<Record<MouthKey, readonly [number, number]>> = {
  A: [0, 0.5], B: [0.2, 0.55], C: [0.42, 0.75], D: [0.8, 0.65], E: [0.62, 0.2], F: [0.36, 0],
};

export interface Speech {
  readonly words: readonly SpeechWord[];
  readonly envelope: readonly number[];
}

/** The voice's loudness at t, linearly between its 30 fps frames. */
export function levelAt(env: readonly number[], time: number): number {
  const f = wrap(time) * 30;
  const i = Math.floor(f);
  const a = env[i % env.length] ?? 0;
  const b = env[(i + 1) % env.length] ?? 0;
  return a + (b - a) * (f - i);
}

/** The talking mouth at t: [open, wide], or null when silent. */
export function talkAt(speech: Speech, time: number): readonly [number, number] | null {
  const t = wrap(time);
  const mouth = faceAt(speech.words, speech.envelope, t).mouth;
  if (mouth === 'A') return null;
  const [open, wide] = MOUTH[mouth];
  return [open * (0.75 + 0.4 * levelAt(speech.envelope, t)), wide];
}

/** The ears flick at each poof and when the heap lands. */
const FLICKS: readonly number[] = [...POOF_TIMES, HEAP.land];
const flickAt = (t: number): number =>
  FLICKS.reduce((s, c) => {
    const u = (t - c - 0.05) / 0.8;
    return u <= 0 || u >= 1 ? s : s + Math.sin(u * Math.PI * 5) * (1 - u) * Math.sin(Math.PI * u);
  }, 0);

/** The heap's weight: he sinks under it as it lands, and slowly straightens. */
const squashAt = (t: number): number => (t < HEAP.land ? 0 : Math.exp(-(t - HEAP.land) * 5) * Math.sin(Math.min(Math.PI / 2, (t - HEAP.land) * 30)));

const overheadOf = (p: BearPose): number => {
  const e = (s: Side): number => elevation(s === 'l' ? p.lRaise : p.rRaise, s === 'l' ? p.lFwd : p.rFwd);
  return smooth(clamp01((Math.min(e('l'), e('r')) - deg(95)) / deg(60)));
};

function bentWhileTurning(p: BearPose): BearPose {
  const out = { ...p } as Record<PoseKey, number>;
  for (const s of ['l', 'r'] as const) {
    const k = (n: string): PoseKey => `${s}${n}` as PoseKey;
    const turning = Math.sin(p[k('Plane')]) ** 2;
    out[k('Elbow')] = p[k('Elbow')] + Math.max(0, deg(140) - p[k('Elbow')]) * turning;
  }
  return out;
}

export const FRAME_X = [40, 1040] as const;
const ELBOW_FUR = 112;
const ramp0 = (x: number, w: number): number => (x <= 0 ? 0 : x < w ? (x * x) / (2 * w) : x - w / 2);
function elbowsInFrame(p: BearPose): BearPose {
  let out = p;
  for (let it = 0; it < 2; it++) {
    const sk = solveBear(out);
    const next = { ...out } as Record<PoseKey, number>;
    for (const side of ['l', 'r'] as const) {
      const hum = sk.by(boneOf(side, 'humerus'));
      const dx = Math.cos(hum.angle);
      const room = (dx < 0 ? BEAR_X + hum.head.x - FRAME_X[0] - ELBOW_FUR : FRAME_X[1] - ELBOW_FUR - BEAR_X - hum.head.x) - 30;
      const need = Math.acos(clamp01(room / Math.max(1e-6, UPPER_ARM * Math.abs(dx))));
      const k = `${side}Fwd` as PoseKey;
      next[k] = p[k] + ramp0(need - p[k], 0.4);
    }
    out = next;
  }
  return out;
}

/** The whole live pose at t. */
export function poseAt(time: number, speech: Speech | null): BearPose {
  const t = wrap(time);
  const { pose: p0, weight } = trackAt(t);
  const p = elbowsInFrame(bentWhileTurning(p0));
  const breath = Math.sin((2 * Math.PI * 10 * t) / LOOP_S);
  const bob = Math.sin((2 * Math.PI * 6 * t) / LOOP_S + 1);
  const sway = Math.sin((2 * Math.PI * 4 * t) / LOOP_S + 0.4);
  const jolt = POOF_TIMES.reduce((s, c) => s + bump(t, c + 0.24, 0.24), 0);
  const level = speech ? levelAt(speech.envelope, t) : 0;
  const talk = speech ? talkAt(speech, t) : null;
  const flick = flickAt(t);
  const over = overheadOf(p);
  const shake = shakeAt(t);
  const sw = shake.k * shake.swing;
  const sw2 = shake.k * Math.sin(2 * Math.PI * 6.5 * (t - HEAP.shake) + 0.9);
  const squash = squashAt(t);
  // the excited bounce: the whole bear hops (bounceAt is <= 0, up)
  const hop = bounceAt(t);
  const holding = weight('hold') + weight('excited');
  return limitPose({
    ...p,
    breath,
    rootX: p.rootX + 24 * sw,
    rootY: p.rootY + 4 * breath - 12 * jolt + hop + 26 * squash + 3 * Math.abs(sw2),
    lean: p.lean - 0.012 * jolt + 0.05 * sw,
    spineBend: p.spineBend + deg(6) * sw,
    spinePitch: p.spinePitch - deg(7) * over - deg(1.2) * breath + deg(6) * squash,
    neckTilt: p.neckTilt + 0.012 * sway + 0.2 * sw2,
    neckPitch: p.neckPitch + deg(1.4) * bob + deg(2.2) * level - deg(3) * over * (1 - holding) + deg(10) * squash,
    headRoll: p.headRoll + 0.016 * sway - 0.03 * level - 0.22 * sw2,
    gape: talk ? Math.max(p.gape, talk[0]) : p.gape,
    wide: talk ? talk[1] : p.wide,
    lid: Math.max(p.lid, 0.75 * shake.k),
    blink: blinkAt(t, BEAR_BLINKS),
    earL: p.earL + 0.3 * flick + 0.55 * sw2,
    earR: p.earR + 0.26 * flick - 0.55 * sw2,
  });
}

/** Bear space to screen. */
export const toWorld = (p: Pt): Pt => pt(BEAR_X + p.x, BEAR_BASE + p.y);

/** Where a paw's centre is on screen. */
export const pawWorld = (pose: BearPose, side: Side): Pt => toWorld(armJoints(pose, side).p);
