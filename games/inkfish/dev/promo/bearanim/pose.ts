import { faceAt, type MouthKey, type SpeechWord } from '../devstory/lipsync';
import { clamp01, smooth } from '../short';
import { BEAR_BASE, BEAR_TRACK, BEAR_X, HOLD, LOOP_S, POOFS, SALMON, wrap, type BearKey } from '../bearfish/story';
import { add, pt, rotate, type Pt } from './geom';
import { apply } from '../rig/skeleton';
import { deg, limitPose, POSE_KEYS, SNAP_KEYS, type BearPose, type PoseKey, type Side } from './channels';
import { armJoints, boneOf, elevation, headCentre, headFrame, PAW_R, reachFor, solveBear, UPPER_ARM, type ArmGoal } from './skeleton';

export { POSE_KEYS, SNAP_KEYS, armJoints, headCentre, PAW_R };
export type { BearPose, PoseKey };

/**
 * The bear's motion as joint angles on his skeleton (skeleton.ts). The story's key poses (bearfish/story.ts's
 * BEAR_TRACK, #173's beat times) are reached by IK once, then everything moves in joint space: each change eases the
 * angles (with anticipation and a settle on the big moves), and the arms travel on natural arcs: the elbow tucks and
 * the arm swings forward (out of the picture) on the way, so paws stay close and inside the frame, and the humerus's
 * turn changes only while the forearm is well bent or nearly straight. The body follows: overhead arms lift the
 * chest and tip the head back, the swipe bends the spine towards the swiping side and shifts the weight, breathing
 * raises the chest and both shoulders. On top: head bobs, nods with the voice, blinks, ear flicks at the poofs and the
 * surprises, the two swipes, the catch. Every pose is eased into the joint limits (channels.ts) at the end.
 */

const BASE: BearPose = {
  rootX: 0, rootY: 0, lean: 0, spineBend: 0, spinePitch: 0, chest: 0, breath: 0,
  neckTilt: 0, neckPitch: 0, headRoll: 0, up: 0, turn: 0.3,
  gape: 0, wide: 0.5, smile: 0.4, tongue: 0, lid: 0.12, blink: 0, eyeOpen: 1, lookX: 0, lookY: 0, brow: 0.2, browTilt: 0, glasses: 0, gild: 0,
  earL: 0, earR: 0,
  lRaise: 0, lFwd: 0, lElbow: 0, lPlane: Math.PI, lWrist: 0, lPalm: 0, lGrip: 0, lChin: 0, lFront: 0,
  rRaise: 0, rFwd: 0, rElbow: 0, rPlane: Math.PI, rWrist: 0, rPalm: 0, rGrip: 0, rChin: 0, rFront: 0,
};

/** The neck's flex that sinks the head's centre `drop` px (it leans forward out of the picture: see skeleton.ts). */
const neckFor = (drop: number): number => Math.acos(Math.cos(deg(66)) * (1 - drop / 160)) - deg(66);

type Face = Partial<Record<PoseKey, number>>;

function key(face: Face, l: ArmGoal, r: ArmGoal): BearPose {
  const body = { ...BASE, ...face };
  const withL = { ...body, ...reachFor(body, 'l', l) };
  // eased into the joint limits, as every live pose is
  return limitPose({ ...withL, ...reachFor(withL, 'r', r) });
}

/** Hanging: nearly straight, the elbows a touch out. */
const HANG_L: ArmGoal = { at: pt(-322, 52), pa: 1.75, palm: 0, front: 0 };
const HANG_R: ArmGoal = { at: pt(330, 52), pa: 1.4, palm: 0, front: 0 };

/** The held fish in bearanim: bearfish's HOLD moved up, turned so its head end dips towards his mouth, bigger. */
export const HOLD_NUDGE = { x: 0, y: -50, rot: -0.24, scale: 1.36 } as const;
/** The grab's body drop, and how far the head sinks (forward, between the raised shoulders). */
const GRAB_DY = 30;
const GRAB_HEAD_DROP = 218;
function onHeldFish(local: Pt): Pt {
  const k = (HOLD.width * HOLD_NUDGE.scale) / 1000;
  const r = rotate(pt(local.x * k, local.y * k), HOLD_NUDGE.rot);
  return pt(HOLD.x + HOLD_NUDGE.x - BEAR_X + r.x, HOLD.y + HOLD_NUDGE.y - BEAR_BASE + r.y);
}
/** The paws hold it from below: the left under the front of its belly, the right at the tail root (gripping). */
export const GRAB_PAWS = { l: onHeldFish(pt(-80, 180)), r: onHeldFish(pt(178, 120)) } as const;

export const KEY_POSES: Readonly<Record<BearKey, BearPose>> = {
  grab: key(
    { rootY: GRAB_DY, neckTilt: 0.05, neckPitch: neckFor(GRAB_HEAD_DROP), headRoll: -0.04, up: 0.8, turn: 0.15, gape: 0.78, wide: 0.75, smile: 0.5, lid: 0, eyeOpen: 1.12, lookX: -0.05, lookY: -1, brow: 0.75, earL: 0.1, earR: 0.1 },
    { at: GRAB_PAWS.l, pa: -0.5, palm: 0, front: 1, bendWrist: true, fwd: 0.4 },
    { at: GRAB_PAWS.r, pa: -2.3, palm: 0, front: 1, bendWrist: true },
  ),
  think: key(
    { neckPitch: neckFor(8), headRoll: -0.1, up: 0.15, turn: 0.32, smile: -0.1, lid: 0.15, lookX: -0.55, lookY: -0.95, brow: 0.55, browTilt: -0.35 },
    { at: pt(40, -545), pa: -1.45, palm: 0, front: 1, chin: 1 },
    HANG_R,
  ),
  smart: key(
    { rootY: -8, chest: 1, neckPitch: neckFor(-24), headRoll: -0.07, up: 0.22, turn: 0.38, smile: 0.85, lid: 0.46, lookX: 0.25, lookY: -0.05, brow: 0.3, browTilt: 0.7, glasses: 1 },
    HANG_L,
    { at: pt(96, -470), pa: 2.9, palm: 0, front: 1 },
  ),
  amazed: key(
    { neckPitch: neckFor(-8), up: 0.12, turn: 0.28, gape: 0.32, wide: 0.3, smile: 0.2, lid: 0, eyeOpen: 1.28, lookX: -0.05, lookY: -0.1, brow: 1, browTilt: -0.15, glasses: 1, earL: 0.18, earR: 0.18 },
    { at: pt(-420, -985), pa: -2.0, palm: 1, front: 0, fwd: 0.75 },
    { at: pt(446, -990), pa: -1.15, palm: 1, front: 0, fwd: 0.75 },
  ),
  shocked: key(
    { neckPitch: neckFor(-14), headRoll: 0.03, up: 0.05, turn: 0.22, gape: 0.25, wide: 0.15, smile: -0.7, lid: 0, eyeOpen: 1.34, lookX: 0, lookY: -0.2, brow: 0.9, browTilt: -0.95, glasses: 1, earL: 0.34, earR: 0.34 },
    { at: pt(-252, -985), pa: -0.9, palm: 0, front: 1 },
    { at: pt(288, -990), pa: -2.25, palm: 0, front: 1 },
  ),
  dopey: key(
    { neckTilt: 0.04, neckPitch: neckFor(6), headRoll: 0.13, up: 0, turn: 0.42, gape: 0.2, wide: 0.6, smile: 1, tongue: 0.8, lid: 0.55, lookX: 0.3, lookY: -0.4, brow: 0.45, browTilt: 0.25, earL: -0.12, earR: -0.12 },
    HANG_L,
    { at: pt(362, 104), pa: 1.4, palm: 0, front: 0, bend: -1 },
  ),
  swipe: key(
    { rootX: 22, spineBend: 0.06, neckTilt: 0.06, neckPitch: neckFor(14), headRoll: 0.16, up: 0, turn: 0.46, gape: 0.2, wide: 0.6, smile: 1, tongue: 0.7, lid: 0.5, lookX: 0.55, lookY: 0.65, brow: 0.45, browTilt: 0.25 },
    HANG_L,
    { at: pt(420, -300), pa: 1.05, palm: 0, front: 0, fwd: 0.45, bend: -1 },
  ),
};

/** The swiping paw down in the water (bearfish PAW_WATER, just under the surface). */
const SWIPE_DOWN: BearPose = key(KEY_POSES.swipe, HANG_L, { at: pt(400, -175), pa: 1.5, palm: 0, front: 0, fwd: 0.45, bend: -1 });
/** The two swipes at the water (bearfish story's SWIPES). */
export const SWIPES = [16.32, 16.86] as const;

// ------------------------------------------------------------------ easing between key poses

type Ease = 'smooth' | 'overshoot' | 'big';
/** One arm's path on a change: elbow tuck and forward swing at mid-move (rad), and when its humerus turns (0..1). */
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

/** How long each change takes and how. Changes at a poof hide under its smoke. */
const MOVE: Readonly<Record<BearKey, Move>> = {
  grab: { d: 0.7, ease: 'smooth', l: { tuck: 1.3, fwd: 1.2, plane: [0.25, 0.85] } },
  think: { d: 1.0, ease: 'big', l: { tuck: 0.45, fwd: 1.0, plane: [0.3, 0.75] }, r: { tuck: 0.5, fwd: 1.05, plane: [0.38, 0.8] } },
  smart: { d: 0.3, ease: 'overshoot', l: { fwd: 0.3 }, r: { tuck: 0.4, fwd: 0.4 } },
  amazed: { d: 0.8, ease: 'big', l: { tuck: 0.9, fwd: 0.9, plane: [0.05, 0.85] }, r: { tuck: 0.6, fwd: 0.9, plane: [0.05, 0.8] } },
  shocked: { d: 0.36, ease: 'big', l: { tuck: 0.3 }, r: { tuck: 0.3 } },
  dopey: { d: 0.5, ease: 'smooth', l: { tuck: 0.8, fwd: 1.1, plane: [0.2, 0.6] }, r: { tuck: 0.8, fwd: 1.1, plane: [0.2, 0.6] } },
  swipe: { d: 0.36, ease: 'smooth', r: { fwd: 0.75 } },
};

/** A smooth start, then a ~7% overshoot that settles: snappy without a jump in speed. */
const easeOvershoot = (u: number): number => {
  const s = smooth(u);
  return s + 1.8 * s * s * (1 - s);
};
/** Anticipation (a small move the other way first), then the move, a slight overshoot and a settle. C1 throughout. */
export function easeBig(u: number): number {
  const s = smooth(u);
  const back = u < 0.3 ? -0.07 * Math.sin((Math.PI * u) / 0.3) ** 2 : 0;
  const over = u > 0.68 ? 0.07 * Math.sin((Math.PI * (u - 0.68)) / 0.32) ** 2 : 0;
  return s + back + over;
}
const EASE: Readonly<Record<Ease, (u: number) => number>> = { smooth, overshoot: easeOvershoot, big: easeBig };

export function lerpPose(a: BearPose, b: BearPose, u: number): BearPose {
  const out = {} as Record<PoseKey, number>;
  for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * u;
  return out;
}

const bumpOf = (u: number): number => Math.sin(Math.PI * clamp01(u)) ** 2;

/** One arm eased along its path from a to b at raw progress u (eased e). */
function armBetween(out: Record<PoseKey, number>, a: BearPose, b: BearPose, side: Side, u: number, e: number, path: ArmPath = {}): void {
  const k = (name: string): PoseKey => `${side}${name}` as PoseKey;
  for (const n of ['Raise', 'Fwd', 'Elbow', 'Wrist', 'Front']) out[k(n)] = a[k(n)] + (b[k(n)] - a[k(n)]) * e;
  // which paw shows switches over the move's middle third
  const swap = smooth(clamp01((u - 0.35) / 0.35));
  for (const n of ['Palm', 'Grip', 'Chin']) out[k(n)] = a[k(n)] + (b[k(n)] - a[k(n)]) * swap;
  const [p0, p1] = path.plane ?? [0, 1];
  out[k('Plane')] = a[k('Plane')] + (b[k('Plane')] - a[k('Plane')]) * smooth(clamp01((u - p0) / (p1 - p0)));
  const bump = bumpOf(u);
  out[k('Elbow')] += (path.tuck ?? 0) * bump;
  out[k('Fwd')] += (path.fwd ?? 0) * bump;
}

/** The track's pose at t, eased from the previous key, and how much of each key it holds (for idle layers). */
export function trackAt(time: number): { readonly pose: BearPose; readonly weight: (k: BearKey) => number } {
  const t = wrap(time);
  let i = 0;
  while (i < BEAR_TRACK.length - 1 && t >= BEAR_TRACK[i + 1]![0]) i++;
  const [at, k] = BEAR_TRACK[i]!;
  const prev = BEAR_TRACK[i === 0 ? BEAR_TRACK.length - 1 : i - 1]![1];
  const m = MOVE[k];
  // the first key's change happened at the end of the last loop (17.02 -> grab) and has settled by the seam
  const u = i === 0 ? 1 : clamp01((t - at) / m.d);
  const e = u >= 1 ? 1 : EASE[m.ease](u);
  const a = KEY_POSES[prev];
  const b = KEY_POSES[k];
  const out = { ...lerpPose(a, b, e) } as Record<PoseKey, number>;
  armBetween(out, a, b, 'l', u, e, m.l);
  armBetween(out, a, b, 'r', u, e, m.r);
  const share = clamp01(e);
  return { pose: out, weight: (q) => (q === k ? share : 0) + (q === prev ? 1 - share : 0) };
}

// ------------------------------------------------------------------ life on top

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Blink start times: every 2-4 s, seeded, all inside the loop (so the seam has none). */
export function blinkTimes(seed: number, loop = LOOP_S): readonly number[] {
  const out: number[] = [];
  let at = 0.9 + hash(seed) * 1.2;
  for (let k = 1; at < loop - 0.4; k++) {
    out.push(at);
    at += 2 + 2 * hash(seed + k * 13.7);
  }
  return out;
}
const BLINK_S = 0.2;
/** 0 open .. 1 shut over one blink: down fast, up a touch slower. */
export function blinkAt(t: number, times: readonly number[]): number {
  for (const b of times) {
    const u = (t - b) / BLINK_S;
    if (u >= 0 && u < 1) return u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65;
  }
  return 0;
}
const BEAR_BLINKS = blinkTimes(3);

/** A bump 0..1..0 centred on c, `half` wide each side (smooth, so continuous). */
const bump = (t: number, c: number, half: number): number => {
  const u = Math.abs(t - c) / half;
  return u >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * u);
};

/** Mouth openings for the lip-sync shapes (devstory/lipsync.ts): how far open, and how wide (vs round). */
const MOUTH: Readonly<Record<MouthKey, readonly [number, number]>> = {
  A: [0, 0.5], B: [0.2, 0.55], C: [0.42, 0.75], D: [0.8, 0.65], E: [0.62, 0.2], F: [0.36, 0],
};

export interface Speech {
  readonly words: readonly SpeechWord[];
  readonly envelope: readonly number[];
}

/** The voice's loudness at t, linearly between its 30 fps frames. */
export function levelAt(env: readonly number[], t: number): number {
  const f = wrap(t) * 30;
  const i = Math.floor(f);
  const a = env[i % env.length] ?? 0;
  const b = env[(i + 1) % env.length] ?? 0;
  return a + (b - a) * (f - i);
}

/** The talking mouth at t: [open, wide], or null when the speaker is silent. */
export function talkAt(speech: Speech, t: number): readonly [number, number] | null {
  const mouth = faceAt(speech.words, speech.envelope, wrap(t)).mouth;
  if (mouth === 'A') return null;
  const [open, wide] = MOUTH[mouth];
  return [open * (0.75 + 0.4 * levelAt(speech.envelope, t)), wide];
}

/** The ears flick (a damped twitch) at each poof and at the two surprises (amazed, shocked). */
const FLICKS: readonly number[] = [...POOFS, 8.2, 11.4];
const flickAt = (t: number): number =>
  FLICKS.reduce((s, c) => {
    const u = (t - c - 0.05) / 0.8;
    return u <= 0 || u >= 1 ? s : s + Math.sin(u * Math.PI * 5) * (1 - u) * Math.sin(Math.PI * u);
  }, 0);

/** The salmon on his head (0..1): a warm glow on his face while the holy salmon lies there. */
const gildAt = (t: number): number => clamp01(Math.min((t - SALMON.appear) / 0.3, (SALMON.slide + 0.35 - t) / 0.35));

/** How overhead both arms are (0 hanging .. 1 both up): lifts the chest and tips the head back. */
const overheadOf = (p: BearPose): number => {
  const e = (s: Side): number => elevation(s === 'l' ? p.lRaise : p.rRaise, s === 'l' ? p.lFwd : p.rFwd);
  return smooth(clamp01((Math.min(e('l'), e('r')) - deg(95)) / deg(60)));
};

/**
 * While the humerus turns (its Plane mid-way), the forearm points at the viewer: its picture angle is only well defined
 * when the elbow is well bent. Keep it bent past 140 deg there, so the paw never spins round the wrist.
 */
function bentWhileTurning(p: BearPose): BearPose {
  const out = { ...p } as Record<PoseKey, number>;
  for (const s of ['l', 'r'] as const) {
    const k = (n: string): PoseKey => `${s}${n}` as PoseKey;
    const turning = Math.sin(p[k('Plane')]) ** 2;
    out[k('Elbow')] = p[k('Elbow')] + Math.max(0, deg(140) - p[k('Elbow')]) * turning;
  }
  return out;
}

/** The frame's sides the arms keep inside (screen x), and how far an elbow's fur reaches past its joint. */
export const FRAME_X = [40, 1040] as const;
const ELBOW_FUR = 112;
/** A C1 ramp: 0 below 0, quadratic over the first `w`, then linear (so a limit eases in instead of a wall). */
const ramp0 = (x: number, w: number): number => (x <= 0 ? 0 : x < w ? (x * x) / (2 * w) : x - w / 2);

/**
 * Keeps both elbows inside the frame: where an elbow (with its fur) would cross a side, the humerus swings forward
 * (out of the picture, so the picture shows less of it) just enough, through a smooth max so the motion stays smooth.
 */
function elbowsInFrame(p: BearPose): BearPose {
  let out = p;
  for (let it = 0; it < 2; it++) {
    const sk = solveBear(out);
    const next = { ...out } as Record<PoseKey, number>;
    for (const side of ['l', 'r'] as const) {
      const hum = sk.by(boneOf(side, 'humerus'));
      const dx = Math.cos(hum.angle);
      // aim a little inside the frame, then let the ramp ease the arm forward before it gets there
      const room = (dx < 0 ? BEAR_X + hum.head.x - FRAME_X[0] - ELBOW_FUR : FRAME_X[1] - ELBOW_FUR - BEAR_X - hum.head.x) - 30;
      const need = Math.acos(clamp01(room / Math.max(1e-6, UPPER_ARM * Math.abs(dx))));
      const k = `${side}Fwd` as PoseKey;
      next[k] = p[k] + ramp0(need - p[k], 0.4);
    }
    out = next;
  }
  return out;
}

/** The whole live pose at t: the track, the arms' extra moves, the body following them, breathing, the voice. */
export function poseAt(time: number, speech: Speech | null): BearPose {
  const t = wrap(time);
  const { pose: p0, weight } = trackAt(t);
  const w = { grab: weight('grab'), swipe: weight('swipe'), dopey: weight('dopey') };
  // the swiping paw dips into the water at each swipe (before the catch takes the arm)
  // (before the catch: from then on its path has the arm)
  const dip = t < CATCH_ARM.from ? SWIPES.reduce((s, c) => Math.max(s, bump(t, c, 0.2)), 0) * w.swipe ** 3 : 0;
  const p1 = dip > 0 ? lerpArm(p0, SWIPE_DOWN, 'r', dip) : p0;
  const p = elbowsInFrame(bentWhileTurning(withCatch(p1, t)));
  const breath = Math.sin((2 * Math.PI * 8 * t) / LOOP_S);
  const bob = Math.sin((2 * Math.PI * 5 * t) / LOOP_S + 1);
  const sway = Math.sin((2 * Math.PI * 4 * t) / LOOP_S + 0.4);
  const jolt = POOFS.reduce((s, c) => s + bump(t, c + 0.24, 0.24), 0);
  // frame 1: he is about to bite, a hungry little bounce towards the fish (3 a second, a whole number a loop)
  const hungry = Math.sin(2 * Math.PI * 3 * t) * w.grab;
  const level = speech ? levelAt(speech.envelope, t) : 0;
  const talk = speech ? talkAt(speech, t) : null;
  const flick = flickAt(t);
  const over = overheadOf(p);
  // the swipe: the spine bends and flexes towards the swiping side, the weight shifts onto it
  const swipeIn = t < CATCH_ARM.from ? dip : catchLean(t);
  return limitPose({
    ...p,
    breath,
    rootX: p.rootX + 16 * swipeIn,
    rootY: p.rootY + 4 * breath - 12 * jolt + 22 * swipeIn + 4 * hungry,
    lean: p.lean - 0.012 * jolt,
    spineBend: p.spineBend + deg(7) * swipeIn,
    spinePitch: p.spinePitch + deg(9) * swipeIn - deg(7) * over - deg(1.2) * breath,
    neckTilt: p.neckTilt + 0.012 * sway,
    neckPitch: p.neckPitch + deg(1.4) * bob + deg(1.8) * hungry + deg(2.2) * level - deg(3) * over * (1 - w.grab),
    headRoll: p.headRoll + 0.016 * sway - 0.03 * level + 0.01 * hungry,
    up: p.up + 0.12 * over,
    lookX: p.lookX + 0.06 * sway * w.dopey,
    gape: talk ? Math.max(p.gape, talk[0]) : p.gape,
    wide: talk ? talk[1] : p.wide,
    blink: blinkAt(t, BEAR_BLINKS),
    earL: p.earL + 0.3 * flick,
    earR: p.earR + 0.26 * flick,
    gild: gildAt(t),
  });
}

/** Blends one arm towards another pose's (the swipe's dip). */
function lerpArm(a: BearPose, b: BearPose, side: Side, u: number): BearPose {
  const out = { ...a } as Record<PoseKey, number>;
  for (const n of ['Raise', 'Fwd', 'Elbow', 'Plane', 'Wrist', 'Palm', 'Grip', 'Chin', 'Front']) {
    const k = `${side}${n}` as PoseKey;
    out[k] = a[k] + (b[k] - a[k]) * u;
  }
  return out;
}

// ------------------------------------------------------------------ the catch

/**
 * The catch: the fish flies up out of the water into his hold (catch.ts carries it in his right paw), ahead of the
 * track's change to grab (17.02); his right arm comes up from the water in joint space: the elbow tucks and the arm
 * swings forward on the way, so the paw comes up close beside his shoulder and in over his head, inside the frame.
 */
const CATCH_ARM = { from: 16.72, to: 17.36 } as const;
/** The live arm (the track and its swipe dip) just before the catch takes it: where the catch's path begins. */
function swipingAt(t: number): BearPose {
  const { pose, weight } = trackAt(t);
  const dip = SWIPES.reduce((s, c) => Math.max(s, bump(t, c, 0.2)), 0) * weight('swipe') ** 3;
  return dip > 0 ? lerpArm(pose, SWIPE_DOWN, 'r', dip) : pose;
}
const CATCH_START: BearPose = swipingAt(CATCH_ARM.from);

/** The swipe's lean carried into the catch, easing off as the paw comes up. */
const CATCH_DIP = SWIPES.reduce((s, c) => Math.max(s, bump(CATCH_ARM.from, c, 0.2)), 0) * trackAt(CATCH_ARM.from).weight('swipe') ** 3;
const catchLean = (t: number): number => (t < CATCH_ARM.from ? 0 : CATCH_DIP * (1 - smooth(clamp01((t - CATCH_ARM.from) / 0.4))));

const CATCH_PAW = armJoints(CATCH_START, 'r').p;
const bez = (a: Pt, b: Pt, c: Pt, d: Pt, u: number): Pt => {
  const v = 1 - u;
  return pt(v * v * v * a.x + 3 * v * v * u * b.x + 3 * v * u * u * c.x + u * u * u * d.x, v * v * v * a.y + 3 * v * v * u * b.y + 3 * v * u * u * c.y + u * u * u * d.y);
};

/**
 * The catch's right arm: the paw follows a path up close beside his right shoulder, then in over his head to the
 * hold (IK each frame with a fixed bend, so the elbow
 * points down while the paw is low and out as it goes overhead, never flipping), so the fish it carries never crosses his face; it eases in from
 * the swipe's joints and out into the grab's.
 */
function withCatch(p: BearPose, t: number): BearPose {
  if (t < CATCH_ARM.from) return p;
  const u = clamp01((t - CATCH_ARM.from) / (CATCH_ARM.to - CATCH_ARM.from));
  const e = 0.35 * u + 0.65 * smooth(u);
  const at = bez(CATCH_PAW, pt(325, -780), pt(430, -1250), GRAB_PAWS.r, e);
  const path = { ...p, ...reachFor(p, 'r', { at, pa: 0, palm: 0, front: 0, bend: -1, fwd: 0.25 * (1 - e) + 0.75 * Math.sin(Math.PI * e) ** 2 }) };
  const start = lerpArm(CATCH_START, path, 'r', smooth(clamp01(u / 0.45)));
  const out = lerpArm(start, KEY_POSES.grab, 'r', smooth(clamp01((u - 0.78) / 0.22))) as Record<PoseKey, number>;
  out.rFront = clamp01((u - 0.45) / 0.35);
  return { ...p, ...pickArm(out, 'r') };
}

const pickArm = (p: BearPose, side: Side): Partial<Record<PoseKey, number>> =>
  Object.fromEntries(['Raise', 'Fwd', 'Elbow', 'Plane', 'Wrist', 'Palm', 'Grip', 'Chin', 'Front'].map((n) => [`${side}${n}`, p[`${side}${n}` as PoseKey]]));

// ------------------------------------------------------------------ places

/** Bear space to screen. */
export function toWorld(_pose: BearPose, p: Pt): Pt {
  return pt(BEAR_X + p.x, BEAR_BASE + p.y);
}

/** The face's features shift with the turn (3/4 view) and the look up (head back). Face-frame offsets. */
export const faceShift = (pose: BearPose): Pt => pt(46 * pose.turn, -62 * pose.up);

/** Where the mouth is, on screen (for the speech bubble's tail). */
export function mouthWorld(pose: BearPose): Pt {
  const f = faceShift(pose);
  return toWorld(pose, apply(headFrame(pose), add(pt(0, 0), pt(f.x + 14, f.y * 1.1 + 70))));
}
