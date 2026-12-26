import { clamp01, curveAt, type Key, ramp, smooth } from '../short';
import { add, type Camera, mul, sub, type V3 } from '../titanoboa/gl/math';
import { EYE, jointAt, type Joint, jointsOf, LENGTH, type Pose, skinAt } from './model';
import { LOOP_S, type Word, WORDS } from './words';

/**
 * The beats, all timed from the words. One: a viper's face fills the frame.
 * Its eye is fake, its scales a pattern, and the camera slides up its "neck"
 * to stubby legs on a twig: a caterpillar, tiny beside a leaf. Two: how it
 * does it, in one unbroken shot. Three: the strike at the lens. Four: a
 * motmot thinks twice. Then into the face again.
 */
export { LOOP_S };
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

const word = (text: string, nth = 0): Word => WORDS.filter((w) => w.text === text)[nth]!;
export const AT = {
  look: word('Look').start, eyes: word('eyes?').start, fake: word('FAKE!').start, scales: word('scales?').start, just: word('Just').start,
  its: word("It's").start, caterpillar: word('CATERPILLAR!').start, scares: word('scares').start, hangs: word('hangs').start, back: word('back').start,
  flips: word('flips').start, puffs: word('puffs').start, end: word('end…').end, snakes: word("snake's").start, head: word('head!').start,
  even: word('even').start, strikes: word('strikes!').start, no: word('no').start, fangs: word('fangs.').start, hungry: word('hungry').start,
  bird: word('bird').start, think: word('think').start, twice: word('twice…').start, trust: word('trust').start,
} as const;

/** Hard cuts, each in a gap between words. */
export const CUT = { trick: 7.5, bird: 16.28, face: 18.42 } as const;
/** The nose meets the lens. */
export const BONK = AT.strikes + 0.13;

const spring = (tau: number, damp: number, speed: number): number =>
  tau <= 0 ? 0 : 1 - Math.exp(-damp * tau) * (Math.cos(speed * tau) + (damp / speed) * Math.sin(speed * tau));

/** The hang that frame 1 opens on. */
export const HANG: Pose = { drop: 90, roll: 90, puff: 1, lift: 80, bendAt: 0.56, yaw: 10, curve: 15, squash: 0, tilt: 0 };
export const REST: Pose = { drop: 2, roll: -18, puff: 0, lift: 0, bendAt: 0.56, yaw: 0, curve: 0, squash: 0, tilt: 0 };

const swayed = (p: Pose, t: number, amount = 1): Pose => {
  const w = (n: number): number => Math.sin((2 * Math.PI * n * t) / LOOP_S);
  return { ...p, yaw: p.yaw + 4 * amount * w(9), drop: p.drop + 1.6 * amount * w(6), lift: p.lift + 2.5 * amount * w(12), tilt: p.tilt + 2 * amount * w(15) };
};

/** The swelling, in pumps with the words: "puffs", "up", "front", "end". */
export function puffing(t: number): number {
  const pump = (from: number, by: number): number => by * spring(t - from, 9, 20);
  return pump(AT.puffs, 0.34) + pump(AT.puffs + 0.24, 0.2) + pump(AT.puffs + 0.5, 0.24) + pump(AT.puffs + 0.72, 0.22);
}

export function poseAt(time: number): Pose {
  const t = wrap(time);
  if (t < CUT.trick) return swayed(HANG, t);
  if (t >= CUT.face) return swayed(HANG, t);
  if (t >= CUT.bird) {
    const stare = ramp(t, CUT.bird + 0.4, AT.think);
    return swayed({ ...HANG, yaw: -66, lift: 74 + 10 * stare, curve: 15 }, t, 0.7);
  }
  // The trick, unbroken: rest, let go, roll, swell, rise.
  const jolt = 5 * Math.sin((t - AT.scares) * 60) * Math.exp(-9 * Math.max(0, t - AT.scares)) * (t > AT.scares ? 1 : 0);
  const drop = REST.drop + 88 * spring(t - AT.hangs + 0.06, 3.1, 7.4) + jolt;
  const roll = REST.roll + (HANG.roll - REST.roll) * spring(t - AT.flips, 6, 9);
  const rise = ramp(t, AT.end + 0.1, AT.head);
  // The strike: drawn back, flung out, flat on the lens, away again, dazed.
  const coil = ramp(t, AT.even - 0.1, AT.strikes - 0.12) * (1 - ramp(t, AT.strikes - 0.06, BONK));
  const out = ramp(t, AT.strikes - 0.04, BONK) * (1 - ramp(t, 15.02, 15.42));
  const dazed = t > 15.1 ? Math.exp(-1.6 * (t - 15.1)) : 0;
  return {
    drop, roll, puff: puffing(t),
    lift: 82 * rise - 26 * coil + 12 * out,
    bendAt: 0.56 - 0.04 * coil - 0.24 * out,
    yaw: 14 * dazed * Math.sin((t - 15.1) * 11),
    curve: 15 * rise + 16 * coil - 20 * out,
    squash: ramp(t, BONK - 0.03, BONK + 0.03) * (1 - ramp(t, 14.98, 15.16)) * (0.85 + 0.15 * Math.cos((t - BONK) * 40) * Math.exp(-7 * Math.max(0, t - BONK))),
    tilt: -8 * coil + 9 * dazed * Math.sin((t - 15.1) * 14),
  };
}

/** How open the false eyes are painted. */
export const eyesOpen = (p: Pose): number => ramp(p.puff, 0.62, 0.94);

/** How much its little legs are treading (the reveal and the rest). */
export const wiggleAt = (t: number): number => Math.sin((2 * Math.PI * 52 * wrap(t)) / LOOP_S);

const hangJoints: readonly Joint[] = jointsOf(HANG);
export const HEAD: V3 = jointAt(hangJoints, 1 - 1.25 / LENGTH).p;
const birdJoints: readonly Joint[] = jointsOf({ ...HANG, yaw: -66 });
const HEAD_SIDE: V3 = jointAt(birdJoints, 1 - 1.3 / LENGTH).p;
/** The false eye nearest the camera, on the skin. */
export function eyePoint(joints: readonly Joint[], side: 1 | -1, puff: number): V3 {
  const s = 1 - EYE.d / LENGTH;
  const j = jointAt(joints, s);
  const q = skinAt(s, side * EYE.phi, puff);
  return add(j.p, add(mul(j.b, q.side), mul(j.v, q.up)));
}
const neck = (s: number): V3 => jointAt(hangJoints, s).p;

export interface Shot {
  readonly at: V3;
  readonly dist: number;
  /** Degrees round to the right and up. */
  readonly yaw: number;
  readonly pitch: number;
  /** Where the target sits on the screen. */
  readonly cx: number;
  readonly cy: number;
}

interface CamKey extends Shot {
  readonly t: number;
}
const key = (t: number, at: V3, dist: number, yaw: number, pitch: number, cy = 740, cx = 540): CamKey => ({ t, at, dist, yaw, pitch, cy, cx });

const eyeAt = eyePoint(hangJoints, -1, 1);
/** Frame 1 and the loop point: the same place, moving in at the same speed. */
const FACE = { dist: 4.7, yaw: 27, pitch: 9, push: -0.14 } as const;

const OPEN: readonly CamKey[] = [
  key(AT.look - 0.02, HEAD, FACE.dist + FACE.push * AT.look, 24, 8, 680),
  key(AT.look + 0.2, HEAD, 4.2, 20, 8, 690, 490),
  key(2.8, HEAD, 4.05, 19, 8, 690, 490),
  key(3.2, eyeAt, 2.75, 40, 20, 690),
  key(4.4, eyeAt, 2.5, 34, 18, 690),
  key(4.8, neck(0.7), 4.3, 14, 34, 720),
  key(5.45, neck(0.55), 4.5, 6, 12, 720),
  key(6.02, neck(0.34), 4.7, 10, 4, 720),
  key(6.42, neck(0.11), 4.6, 16, 0, 660),
  key(AT.caterpillar - 0.02, neck(0.1), 4.5, 16, 0, 660),
  key(AT.caterpillar + 0.32, [-0.6, -3.6, 0], 27, 4, 3, 740),
  key(CUT.trick, [-0.6, -3.6, 0], 26, 4, 3, 740),
];

/** Where the head is when it hits the lens. */
const struck: V3 = jointAt(jointsOf(poseAt(BONK + 0.1)), 1 - 0.9 / LENGTH).p;

const TRICK: readonly CamKey[] = [
  key(CUT.trick, [0.1, -1, 0], 19.5, -8, 4, 700),
  key(AT.hangs - 0.1, [0, -1.1, 0], 18.6, -8, 4, 700),
  key(AT.hangs + 0.26, [-1.8, -3.9, 0], 19.4, 0, 3, 690),
  key(10.2, [-1.9, -4.0, 0], 17.4, 4, 3, 690),
  key(AT.puffs, [-2.1, -5.5, 0], 13.5, 6, 4, 700),
  key(AT.end, [-1.9, -6.0, 0.2], 9.6, 6, 6, 600),
  key(AT.head + 0.1, HEAD, 5.7, 6, 14, 680),
  key(AT.strikes - 0.1, HEAD, 7, 0, 12, 600),
  key(BONK, struck, 3.7, 0, 4, 760),
  key(15.0, struck, 3.6, 0, 4, 760),
  key(15.42, HEAD, 5.9, 0, 9, 570, 580),
  key(CUT.bird, HEAD, 5.7, 0, 8, 570, 560),
];

const easeKeys = (keys: readonly CamKey[], t: number): Shot => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1]!.t) i++;
  const a = keys[i]!;
  const b = keys[i + 1]!;
  const u = smooth(clamp01((t - a.t) / (b.t - a.t)));
  const mix = (x: number, y: number): number => x + (y - x) * u;
  return {
    at: [mix(a.at[0], b.at[0]), mix(a.at[1], b.at[1]), mix(a.at[2], b.at[2])],
    dist: Math.exp(mix(Math.log(a.dist), Math.log(b.dist))), yaw: mix(a.yaw, b.yaw), pitch: mix(a.pitch, b.pitch), cx: mix(a.cx, b.cx), cy: mix(a.cy, b.cy),
  };
};

export function shotAt(time: number): Shot {
  const t = wrap(time);
  if (t < AT.look - 0.02) {
    const u = t / (AT.look - 0.02);
    return { at: HEAD, dist: FACE.dist + FACE.push * t, yaw: FACE.yaw - 3 * u * u, pitch: FACE.pitch - u * u, cx: 540, cy: 680 };
  }
  // The slide along the "neck" does not stop at each key: read it as one curve.
  if (t >= 4.4 && t < AT.caterpillar - 0.02) {
    const part = OPEN.filter((k) => k.t >= 4.4 && k.t < AT.caterpillar);
    const c = (f: (k: CamKey) => number): number => curveAt(part.map((k, i): Key => ({ t: k.t, at: f(k), ...(i === 0 || i === part.length - 1 ? { rate: 0 } : {}) })), t).at;
    return { at: [c((k) => k.at[0]), c((k) => k.at[1]), c((k) => k.at[2])], dist: c((k) => k.dist), yaw: c((k) => k.yaw), pitch: c((k) => k.pitch), cx: 540, cy: c((k) => k.cy) };
  }
  if (t < CUT.trick) return easeKeys(OPEN, t);
  if (t < CUT.bird) return easeKeys(TRICK, t);
  if (t < CUT.face) return { at: HEAD_SIDE, dist: 10.4 - 0.25 * (t - CUT.bird), yaw: 0, pitch: 7, cx: 860, cy: 600 };
  const dist = curveAt([{ t: CUT.face, at: 10.5, rate: -9 }, { t: LOOP_S, at: FACE.dist, rate: FACE.push }], t).at;
  return { at: HEAD, dist, yaw: FACE.yaw, pitch: FACE.pitch, cx: 540, cy: 680 };
}

/** The lens rings when it is struck. */
export function shakeAt(time: number): { readonly x: number; readonly y: number } {
  const u = wrap(time) - BONK;
  if (u < 0 || u > 0.6) return { x: 0, y: 0 };
  const k = 34 * Math.exp(-7 * u);
  return { x: k * Math.sin(u * 62), y: k * Math.cos(u * 51) };
}

const FOCAL = 2380;
export function cameraAt(time: number): Camera {
  const planned = shotAt(time);
  const t = wrap(time);
  // On the eye, the camera follows the eye as the head sways.
  const hold = t < CUT.trick ? ramp(t, 2.85, 3.15) * (1 - ramp(t, 4.4, 4.75)) : 0;
  const s = hold > 0 ? { ...planned, at: add(planned.at, mul(sub(eyePoint(jointsOf(poseAt(t)), -1, 1), eyeAt), hold)) } : planned;
  const shake = shakeAt(time);
  const [y, p] = [(s.yaw * Math.PI) / 180, (s.pitch * Math.PI) / 180];
  const eye = add(s.at, mul([Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], s.dist));
  return { eye, at: s.at, f: FOCAL, cx: s.cx + shake.x, cy: s.cy + shake.y };
}

/** Where along the skin (texture u) the gleam over the "scales" is; far away when there is none. It runs up the neck, head to twig. */
export function sweepAt(time: number): number {
  const t = wrap(time);
  if (t < AT.just - 0.05 || t > 6.3) return -9;
  return 0.42 - 0.36 * ((t - AT.just + 0.05) / (6.3 - AT.just + 0.05));
}

/** The motmot: hops in hungry, freezes in mid-hop, comes down on tiptoe and creeps off. */
export interface BirdPose {
  readonly x: number;
  readonly lift: number;
  /** Radians the body leans forward from upright. */
  readonly lean: number;
  readonly beak: number;
  /** 0 calm, 1 wide with fright. */
  readonly alarm: number;
  readonly tail: number;
  /** The two feet's lift while creeping. */
  readonly feet: readonly [number, number];
  readonly wing: number;
  /** Where it looks: 1 at the "snake", less turns the head away. */
  readonly look: number;
}
export const FREEZE = { from: AT.bird + 0.16, to: AT.twice + 0.04 } as const;

export function birdAt(time: number): BirdPose | null {
  const t = wrap(time);
  if (t < CUT.bird || t >= CUT.face) return null;
  const hop = (from: number, len: number): number => clamp01((t - from) / len);
  const [a, b] = [hop(16.42, 0.26), hop(16.78, 0.26)];
  // The third hop stops at its top, hangs there, then drops.
  const rise = Math.sin((Math.PI / 2) * hop(FREEZE.from - 0.13, 0.13));
  const fall = hop(FREEZE.to, 0.12);
  const arc = (u: number): number => Math.sin(Math.PI * u);
  const creep = clamp01((t - FREEZE.to - 0.12) / (CUT.face - FREEZE.to - 0.12));
  const steps = creep * 3;
  const alarm = ramp(t, FREEZE.from - 0.03, FREEZE.from + 0.07);
  return {
    x: 78 + 66 * smooth(a) + 66 * smooth(b) + 34 * rise - 150 * creep,
    lift: 62 * arc(a) + 62 * arc(b) + 84 * rise * (1 - fall ** 2),
    lean: 0.24 + 0.2 * (arc(a) + arc(b)) - 0.42 * alarm,
    beak: Math.max(0.5 * arc(hop(16.4, 0.3)), 0.75 * arc(hop(16.8, 0.36)), alarm * (0.35 - 0.3 * creep)),
    alarm, tail: 0.24 * Math.sin((t - 16) * 9) * (1 - alarm) + 0.32 * alarm,
    feet: [Math.max(0, Math.sin(steps * Math.PI * 2)) * alarm, Math.max(0, -Math.sin(steps * Math.PI * 2)) * alarm],
    wing: Math.max(0.5 * (arc(a) + arc(b)), alarm * (1 - fall)),
    look: 1,
  };
}

/** The shadow of something with wings, crossing the resting caterpillar: 0..1 of its way over, or null. */
export const shadowAt = (time: number): number | null => {
  const t = wrap(time);
  const u = (t - (AT.scares - 0.32)) / 0.85;
  return u > 0 && u < 1 ? u : null;
};
