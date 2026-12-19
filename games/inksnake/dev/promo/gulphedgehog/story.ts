import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../short';
import type { Pt } from '../sprites';

/**
 * "Fits or not?", the savanna edge at dusk: an African rock python and a
 * hedgehog, seen from above like the game's board, one fixed camera.
 *
 *   0     frame 1: the python gaping, the hedgehog facing it; "fits or not?"
 *   0.95  "!"; 1.1 the hedgehog rolls into a spiky ball
 *   1.4   the python winds back, 1.68 it lunges: the ball is in its jaws
 *   2.6, 3.9, 5.2  three heaves: the ball goes in a little and springs back
 *   5.85  the python trembles, jaws stretched round the burr
 *   6.25  "NOPE"; 6.6 it spits the ball out: a flight, two bounces, a roll
 *   7.9   the hedgehog unrolls, dizzy; 9.2 it glares; 10 it waddles off
 *   9     the fact line
 *   14    the next hedgehog waddles in; 17.2 the python opens wide again
 *   21    frame 1 again.
 */
export const LOOP_S = 21;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** Screen px per art unit: the python's art, and the hedgehog's. */
export const PY_SCALE = 6.4;
export const HOG_SCALE = 5.6;
/** The mantle's centre lies this many art units behind the hedgehog's origin. */
export const MANTLE_BACK = 4;

export const HEAD0: Pt = { x: 200, y: 770 };
export const SPOT: Pt = { x: 580, y: 770 };

export const ALARM_AT = 0.95;
export const ROLL_AT = 1.1;
export const ROLL_S = 0.45;
export const WIND_AT = 1.12;
export const LUNGE_AT = 1.4;
export const CONTACT_AT = 1.68;
export const HEAVES = [2.6, 3.9, 5.2] as const;
export const SHUDDER_AT = 5.85;
export const NOPE_AT = 6.25;
export const SPIT_AT = 6.6;
export const REST_AT = 7.75;
export const UNROLL_AT = 7.9;
export const UNROLL_S = 0.45;
export const FACE_AT = 9.2;
export const GLARE_AT = 9.6;
export const TURN_AT = 10;
export const FACT_FROM = 9;
export const FACT_TO = 14;
export const NEXT_FROM = 13.6;
export const ARRIVE_AT = 17.2;
export const LOOK_AT = 15.9;
export const OPEN_AT = 17.2;

// ---------------------------------------------------------------- the ball

/** Art units of the ball's centre in front of the python head's origin, at first contact. */
const IN_MOUTH = 28;
const PUSH = 3.2;
const BACK = 0.9;

/** The ball's centre from the head's origin while it's in the jaws, art units. */
export function ballLocal(t: number): number {
  let x = IN_MOUTH;
  for (const h of HEAVES) x += -PUSH * ramp(t, h, h + 0.28) + BACK * ramp(t, h + 0.45, h + 0.75);
  return x;
}

/** The ball's centre at the first contact. */
export const BALL_REST: Pt = { x: SPOT.x + MANTLE_BACK * HOG_SCALE, y: SPOT.y };
const CONTACT_D = BALL_REST.x - IN_MOUTH * PY_SCALE - HEAD0.x;

const SHOVE = 22;
const shoves = (t: number): number => HEAVES.reduce((s, h) => s + SHOVE * ramp(t, h, h + 0.28) - 8 * ramp(t, h + 0.45, h + 0.75), 0);
const SPIT_JERK = 170;

/** How far forward the python's head is of its rest, px. */
const HEAD: readonly Key[] = [
  { t: 0, at: 0, rate: 0 },
  { t: WIND_AT, at: 0, rate: 0 },
  { t: LUNGE_AT, at: -34, rate: 0 },
  { t: CONTACT_AT, at: CONTACT_D, rate: 0 },
  { t: SHUDDER_AT, at: CONTACT_D, rate: 0 },
];
export function headD(t: number): number {
  if (t < SHUDDER_AT) return curveAt(HEAD, t).at + (t >= HEAVES[0] ? shoves(t) : 0);
  const held = curveAt(HEAD, SHUDDER_AT).at + shoves(SHUDDER_AT);
  if (t < SPIT_AT) return held + 5 * Math.sin((t - SHUDDER_AT) * 46) * ramp(t, SHUDDER_AT, SHUDDER_AT + 0.2);
  const back = held - SPIT_JERK * ramp(t, SPIT_AT, SPIT_AT + 0.14);
  const home = ramp(t, 8.2, 9.8);
  return (back + 40 * Math.sin(Math.min(1, (t - SPIT_AT) / 0.5) * Math.PI) * 0.4) * (1 - home);
}

/** The head's sideways shake, -1 .. 1: the shudder round the burr, then the "bleh" after the spit. */
export function shake(t: number): number {
  if (t >= SHUDDER_AT && t < SPIT_AT) return 0.35 * Math.sin((t - SHUDDER_AT) * 38) * ramp(t, SHUDDER_AT, SHUDDER_AT + 0.25);
  if (t >= SPIT_AT + 0.12 && t < 8.3) {
    const s = t - SPIT_AT - 0.12;
    return Math.sin(s * 22) * Math.exp(-s * 1.6) * ramp(t, SPIT_AT + 0.12, SPIT_AT + 0.22);
  }
  return 0;
}

export type PyPose = 'shut' | 'open' | 'strike';
/**
 * Frame 1 has the mouth shut, so the head reads as a snake's. It parts at the
 * wind-up and opens wide for the lunge, closes on the ball ('strike': the jaws
 * wrap it), stretches open on each heave, snaps shut after the spit.
 */
export function pyPose(t: number): PyPose {
  if (t < 1.2) return 'shut';
  if (t < 1.34) return 'strike';
  if (t < CONTACT_AT - 0.06) return 'open';
  if (t < SPIT_AT) return HEAVES.some((h) => t > h - 0.1 && t < h + 0.3) ? 'open' : 'strike';
  if (t < SPIT_AT + 0.16) return 'open';
  if (t < SPIT_AT + 0.3) return 'strike';
  return 'shut';
}

/** The jaws are clamping round the ball just now (it squashes a little). */
export const squeezeAt = (t: number): number => (pyPose(t) === 'strike' && t >= CONTACT_AT - 0.1 && t < SPIT_AT ? 1 : 0);

/** The tongue's length out, 0 .. 1 (only with the mouth shut). */
export function tongue(t: number): number {
  for (const s of [0.45, 8.4, 8.8, 15.9, 16.3, 16.7, 19.6]) if (t >= s && t < s + 0.28) return Math.sin(((t - s) / 0.28) * Math.PI);
  return 0;
}

// ---------------------------------------------------------------- the ball in flight

export interface Flight {
  readonly x: number;
  readonly y: number;
  /** Height off the ground, px. */
  readonly z: number;
  readonly spin: number;
}

/** Where the spat ball lands on its first bounce, its second, its third, and where it rolls to. */
export const LANDS: readonly Pt[] = [{ x: 760, y: 784 }, { x: 780, y: 794 }, { x: 790, y: 799 }, { x: 796, y: 802 }];
const HOPS: readonly (readonly [number, number, number])[] = [[0, 0.42, 150], [0.42, 0.66, 52], [0.66, 0.82, 16], [0.82, 1.2, 0]];

export function mouthBall(t: number): Pt {
  const d = headD(t);
  const wob = shake(t);
  return { x: HEAD0.x + d + ballLocal(t) * PY_SCALE, y: HEAD0.y + 38 * wob };
}

export function flightAt(t: number): Flight | null {
  const s = t - SPIT_AT;
  if (s < 0) return null;
  const start = mouthBall(SPIT_AT);
  const hop = HOPS.findIndex(([a, b]) => s >= a && s < b);
  if (hop < 0) return { x: LANDS[3]!.x, y: LANDS[3]!.y, z: 0, spin: 0 };
  const [a, b, h] = HOPS[hop]!;
  const u = (s - a) / (b - a);
  const from = hop === 0 ? start : LANDS[hop - 1]!;
  const to = LANDS[hop]!;
  const ease = hop === 3 ? 1 - (1 - u) ** 2 : u;
  return { x: lerp(from.x, to.x, ease), y: lerp(from.y, to.y, ease), z: h * 4 * u * (1 - u), spin: 0 };
}

/** The ball's spin, radians, from the spit until it stops. */
export const spinAt = (t: number): number => (t < SPIT_AT ? 0 : 9 * (1 - (1 - clamp01((t - SPIT_AT) / 1.2)) ** 3));

// ---------------------------------------------------------------- the hedgehogs

export interface HogPose {
  readonly x: number;
  readonly y: number;
  /** The way it faces, radians. */
  readonly facing: number;
  /** 0 walking .. 1 a ball. */
  readonly ball: number;
  readonly spin: number;
  /** Waddle phase for the feet (0 .. 1 per step), or -1 standing. */
  readonly step: number;
  /** A squash of the whole animal (1 = none) and a lift off the ground, px. */
  readonly squash: number;
  readonly lift: number;
  readonly tilt: number;
}

const PI = Math.PI;
const STAND = { facing: PI, ball: 0, spin: 0, step: -1, squash: 1, lift: 0, tilt: 0 } as const;

const hopUp = (t: number, from: number, dur: number, h: number): number => {
  const u = (t - from) / dur;
  return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0;
};

/** The first hedgehog: stands, rolls up, is the ball (placed elsewhere), unrolls, glares, waddles off. */
export function hogAt(t: number): HogPose | null {
  if (t < ROLL_AT) {
    const squat = ramp(t, ALARM_AT, ALARM_AT + 0.08) * (1 - ramp(t, ALARM_AT + 0.08, ROLL_AT));
    return { ...STAND, x: SPOT.x, y: SPOT.y, lift: hopUp(t, ALARM_AT, 0.16, 18), squash: 1 + 0.06 * squat };
  }
  if (t < ROLL_AT + ROLL_S) {
    const u = (t - ROLL_AT) / ROLL_S;
    const roll = ramp(u, 0.15, 0.7);
    return { ...STAND, x: SPOT.x, y: SPOT.y, ball: roll, spin: 2 * PI * ramp(u, 0, 1), lift: hopUp(t, ROLL_AT, ROLL_S, 30), squash: 1 + 0.08 * Math.sin(u * PI) };
  }
  if (t < UNROLL_AT) return null;
  return afterSpit(t);
}

const REST = LANDS[3]!;
const away = Math.atan2(250, 520);

function afterSpit(t: number): HogPose | null {
  const s = t - UNROLL_AT;
  const dizzy = Math.sin(s * 11) * Math.exp(-s * 0.9) * (1 - ramp(t, 8.5, 8.9));
  const centre = { x: REST.x, y: REST.y };
  if (t < UNROLL_AT + UNROLL_S) {
    const u = s / UNROLL_S;
    return { ...STAND, x: centre.x, y: centre.y, facing: 0.15, ball: 1 - ramp(u, 0.2, 0.75), spin: -2 * PI * ramp(u, 0, 1), lift: hopUp(t, UNROLL_AT, UNROLL_S, 26), squash: 1 + 0.08 * Math.sin(u * PI) };
  }
  if (t < FACE_AT) {
    return { ...STAND, x: centre.x, y: centre.y, facing: 0.15 + dizzy * 0.5 + PI * ramp(t, 8.8, FACE_AT), tilt: 0.1 * dizzy };
  }
  if (t < TURN_AT) {
    // Glares at the python, then shakes its spines.
    const shiver = 0.06 * Math.sin((t - GLARE_AT) * 40) * window01(t, GLARE_AT, TURN_AT, 0.05);
    return { ...STAND, x: centre.x, y: centre.y, facing: PI + 0.15 + shiver, tilt: shiver * 0.8 };
  }
  // Turns and waddles off down the right, speeding up a little.
  const w = t - TURN_AT;
  const dist = 40 * w + 70 * w * w;
  const turn = ramp(t, TURN_AT, TURN_AT + 0.5);
  const facing = lerp(PI + 0.15, away, turn);
  const px = centre.x + Math.cos(away) * dist;
  const py = centre.y + Math.sin(away) * dist;
  if (px > 1400) return null;
  return { ...STAND, x: px, y: py, facing, step: (w * 2.6) % 1, tilt: 0.07 * Math.sin(w * 2 * PI * 2.6), lift: 0 };
}

/** The next hedgehog, in from the lower right to frame 1's spot. */
const IN_X: readonly Key[] = [{ t: NEXT_FROM, at: 1290, rate: -240 }, { t: ARRIVE_AT, at: SPOT.x, rate: 0 }];
const IN_Y: readonly Key[] = [{ t: NEXT_FROM, at: 1060, rate: -130 }, { t: ARRIVE_AT, at: SPOT.y, rate: 0 }];

export function nextHogAt(t: number): HogPose | null {
  if (t < NEXT_FROM) return null;
  if (t >= ARRIVE_AT) return { ...STAND, x: SPOT.x, y: SPOT.y };
  const [x, y] = [curveAt(IN_X, t), curveAt(IN_Y, t)];
  const speed = Math.hypot(x.rate, y.rate);
  const raw = Math.atan2(y.rate, x.rate);
  const heading = raw < 0 ? raw + 2 * PI : raw;
  const settle = ramp(t, ARRIVE_AT - 0.9, ARRIVE_AT);
  return { ...STAND, x: x.at, y: y.at, facing: lerp(heading, PI, settle), step: speed > 8 ? ((t - NEXT_FROM) * 2.6) % 1 : -1, tilt: 0.07 * Math.sin((t - NEXT_FROM) * 2 * PI * 2.6) * Math.min(1, speed / 60) };
}

export const alarmAt = (t: number): number => {
  const s = t - ALARM_AT;
  if (s < 0 || s > 0.75) return 0;
  const grow = s < 0.1 ? (s / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (s - 0.1) / 0.08);
  return grow * (1 - ramp(s, 0.6, 0.75));
};

// ---------------------------------------------------------------- the camera

/** Screen px per world px, and the world spot that sits at the middle of the frame's x and at CAM_ANCHOR_Y. */
export const ZOOM = 1.5;
export const CAM_Y = 780;
export const CAM_ANCHOR_Y = 940;
const CAM: readonly Key[] = [
  { t: 0, at: 424, rate: 0 },
  { t: 1.2, at: 424, rate: 0 },
  { t: 1.9, at: 500 },
  { t: 5.9, at: 530 },
  { t: 7, at: 570 },
  { t: 9.2, at: 570 },
  { t: 11, at: 520 },
  { t: 14, at: 460 },
  { t: 17, at: 424, rate: 0 },
  { t: LOOP_S, at: 424, rate: 0 },
];
export const camX = (t: number): number => curveAt(CAM, t).at;
