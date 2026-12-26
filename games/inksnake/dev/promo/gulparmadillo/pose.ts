import { cub } from '../../../src/art/kit';
import { ramp, window01 } from '../short';
import type { Pt } from '../sprites';
import { airHeight, ALARM_AT, APEX_AT, AXIS_Y, BOING_AT, FALL_AT, GROUND_Y, GULP_AT, HEAD_LEN, hopAt, LAND_AT, LUNGE_AT, NOSE_X, noseX, NECK_W, OFF_AT, phaseAt, POP_AT, POP_END, REST_AT, RIM_OUT, rimAt, THUD_AT } from './story';

/** Where the boa's head is and which way it points, its spine behind it, and the armadillo's place, frame by frame. All in screen px. */

export interface HeadPose {
  /** The lips: midway between the jaw tips, on the meal's axis. */
  readonly p: Pt;
  /** Unit way out of the mouth, and up off the crown. */
  readonly e: Pt;
  readonly up: Pt;
}

const REST = { x: 186, y: GROUND_Y - 57 } as const;
const DEG = Math.PI / 180;

/** The head on its own, off the meal: x, y, and its tilt up from facing left (degrees; 90 looks straight up). */
const HEAD: readonly { readonly t: number; readonly x: number; readonly y: number; readonly tilt: number }[] = [
  { t: OFF_AT, x: 822, y: AXIS_Y, tilt: 0 },
  { t: OFF_AT + 0.25, x: 806, y: AXIS_Y - 40, tilt: 8 },
  { t: BOING_AT, x: 802, y: AXIS_Y - 40, tilt: 6 },
  { t: BOING_AT + 0.2, x: 800, y: AXIS_Y - 90, tilt: 24 },
  { t: BOING_AT + 0.7, x: 600, y: 500, tilt: 78 },
  { t: FALL_AT - 0.3, x: 520, y: 520, tilt: 88 },
  { t: LAND_AT, x: 516, y: 520, tilt: 88 },
  { t: LAND_AT + 0.08, x: 512, y: 566, tilt: 84 },
  { t: THUD_AT, x: 430, y: AXIS_Y + 6, tilt: 0 },
  { t: GULP_AT - 0.14, x: 436, y: AXIS_Y, tilt: 0 },
  { t: REST_AT, x: REST.x, y: REST.y, tilt: 0 },
  { t: POP_AT, x: REST.x, y: REST.y, tilt: 0 },
  { t: POP_AT + 0.25, x: 560, y: AXIS_Y - 40, tilt: 4 },
  { t: POP_END, x: NOSE_X - RIM_OUT, y: AXIS_Y, tilt: 0 },
];
/** Eased from one held pose to the next. */
function headKey(t: number, pick: 'x' | 'y' | 'tilt'): number {
  const i = Math.max(0, HEAD.findIndex((k) => t < k.t) - 1);
  if (t >= HEAD[HEAD.length - 1]!.t) return HEAD[HEAD.length - 1]![pick];
  const [a, b] = [HEAD[i]!, HEAD[i + 1]!];
  return a[pick] + (b[pick] - a[pick]) * ramp(t, a.t, b.t);
}

const TREMBLE = (t: number): number => (t > ALARM_AT - 0.3 && t < BOING_AT ? 2 * Math.sin(t * 70) : 0);

export function headPose(t: number): HeadPose {
  const held = t < OFF_AT || t >= POP_END;
  const nod = Math.atan2(hopAt(t, HEAD_LEN) - hopAt(t, 0), HEAD_LEN);
  const tilt = held ? 0 : headKey(t, 'tilt') * DEG - nod;
  const e = { x: -Math.cos(tilt), y: -Math.sin(tilt) };
  const up = { x: -e.y, y: e.x };
  if (held) return { p: { x: noseX(t) - (rimAt(t) ?? 0), y: AXIS_Y }, e, up };
  return { p: { x: headKey(t, 'x') + TREMBLE(t), y: headKey(t, 'y') - hopAt(t, 0) }, e, up };
}

// ---------------------------------------------------------------- the spine

export interface SpinePoint extends Pt {
  readonly heading: number;
  /** Arc length behind the lips. */
  readonly d: number;
  /** How far it's off the ground by a hop, px. */
  readonly hop: number;
}

export const STEP = 5;
const BODY_Y = GROUND_Y - NECK_W / 2;

/** Points `STEP` apart along a polyline, up to `length`. */
function resample(line: readonly Pt[], length: number): Pt[] {
  const walk = line.slice(1).reduce<{ out: Pt[]; carry: number }>((acc, b, i) => {
    const a = line[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(0, Math.floor((len - acc.carry) / STEP) + 1);
    const pts = len <= acc.carry ? [] : Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * (acc.carry + k * STEP)) / len, y: a.y + ((b.y - a.y) * (acc.carry + k * STEP)) / len }));
    const carry = len <= acc.carry ? acc.carry - len : acc.carry + n * STEP - len;
    return { out: [...acc.out, ...pts], carry };
  }, { out: [], carry: 0 });
  return walk.out.slice(0, Math.ceil(length / STEP));
}

/** The boa from its lips back: straight through the head, then down onto the ground and off to the right. */
export function spineAt(t: number, straight: number): readonly SpinePoint[] {
  const { p } = headPose(t);
  const tilt = t < OFF_AT || t >= POP_END ? 0 : headKey(t, 'tilt') * DEG;
  const e = { x: -Math.cos(tilt), y: -Math.sin(tilt) };
  const lips = { x: p.x, y: p.y + hopAt(t, 0) };
  const q = { x: lips.x - e.x * straight, y: lips.y - e.y * straight };
  const drop = Math.abs(BODY_Y - q.y);
  const far = { x: Math.max(q.x + 300 + drop * 0.5, 700), y: BODY_Y };
  const pull = Math.min(330, 120 + drop * 0.32);
  const bend = cub(q, { x: q.x - e.x * pull, y: q.y - e.y * pull }, { x: far.x - 170 - drop * 0.4, y: BODY_Y }, far, 40);
  const flat = resample([lips, q, ...bend.slice(1), { x: far.x + 1600, y: BODY_Y }], 1900);
  return flat.map((s, i) => {
    const [a, b] = [flat[Math.max(0, i - 1)]!, flat[Math.min(flat.length - 1, i + 1)]!];
    const [ha, hb] = [hopAt(t, Math.max(0, i - 1) * STEP), hopAt(t, (i + 1) * STEP)];
    const hop = hopAt(t, i * STEP);
    return { x: s.x, y: s.y - hop, d: i * STEP, hop, heading: Math.atan2(a.y - ha - (b.y - hb), a.x - b.x) };
  });
}

// ---------------------------------------------------------------- the armadillo

export interface MealPose {
  /** Its nose, the way its nose points, and up off its back. */
  readonly nose: Pt;
  readonly fwd: Pt;
  readonly up: Pt;
  /** Stretched along its up axis: squashed before the jump, stretched in the air. */
  readonly tall: number;
  readonly face: 'grumpy' | 'alarm';
  readonly ear: number;
  readonly fore: number;
  readonly hind: number;
  readonly tail: number;
  /** Height off the ground, for its shadow; null when it has no business with the ground. */
  readonly height: number | null;
}

const RIGHT = { fwd: { x: 1, y: 0 }, up: { x: 0, y: -1 } } as const;

/** The forelegs dug in against the pull, slanting back under it. */
const BRACE = 0.5;

const earFlick = (t: number): number => 0.16 * Math.sin(2 * Math.PI * 2 * t) * (Math.sin((2 * Math.PI * t) / 1.5) > 0.2 ? 1 : 0.25);
/** The ears fold flat as the lips come to them. */
const earFold = (rim: number): number => -1.25 * ramp(rim, 95, 165) * (1 - ramp(rim, 700, 900));

function onGround(t: number): MealPose {
  const rim = rimAt(t) ?? -200;
  const crouch = ramp(t, ALARM_AT + 0.1, BOING_AT - 0.02);
  const brace = ramp(rim, 150, 320);
  return {
    nose: { x: noseX(t), y: AXIS_Y + 34 * crouch }, ...RIGHT, tall: 1 - 0.13 * crouch,
    face: t > ALARM_AT ? 'alarm' : 'grumpy',
    ear: earFold(rim) + earFlick(t) + 0.12 * ramp(t, ALARM_AT, ALARM_AT + 0.08),
    fore: BRACE * brace + 0.1 * Math.sin(2 * Math.PI * 6 * t) * window01(t, 0.05, LUNGE_AT, 0.15),
    hind: -0.16 * brace, tail: 0.06 * Math.sin((2 * Math.PI * t) / 0.75) + 0.25 * crouch, height: 0,
  };
}

/** The middle of it, which it turns about in the air. */
const MID_A = 330;

/** Straight up, legs out; hanging there, paddling; then over onto its nose and down into the mouth. */
function inAir(t: number): MealPose {
  const s = ramp(t, BOING_AT, BOING_AT + 0.12);
  const over = ramp(t, FALL_AT - 0.12, LAND_AT - 0.12);
  const { p, e } = headPose(LAND_AT);
  const from = noseX(BOING_AT) - MID_A;
  const mid = { x: from + (p.x + e.x * MID_A - from) * over, y: AXIS_Y + 34 * (1 - s) - airHeight(t) };
  const wobble = 0.07 * Math.sin((2 * Math.PI * (t - APEX_AT)) / 0.75) * window01(t, APEX_AT, FALL_AT, 0.2);
  const turn = Math.atan2(-e.y, -e.x) * over + wobble;
  const fwd = { x: Math.cos(turn), y: Math.sin(turn) };
  const paddle = window01(t, APEX_AT + 0.45, LAND_AT, 0.2);
  return {
    nose: { x: mid.x + fwd.x * MID_A, y: mid.y + fwd.y * MID_A }, fwd, up: { x: fwd.y, y: -fwd.x },
    tall: 0.87 + 0.25 * s - 0.12 * ramp(t, APEX_AT - 0.25, APEX_AT), face: 'alarm',
    ear: 0.12 + 0.16 * Math.sin(t * 22) * paddle, fore: s * (-0.95 + 0.4 * Math.sin(t * 24) * paddle), hind: s * (0.95 + 0.4 * Math.cos(t * 24) * paddle),
    tail: 0.25 - 0.5 * s + 0.5 * window01(t, APEX_AT - 0.2, FALL_AT, 0.3), height: airHeight(t),
  };
}

function inMouth(t: number): MealPose {
  const { p, e, up } = headPose(t);
  const rim = rimAt(t) ?? -1000;
  const fwd = { x: -e.x, y: -e.y };
  const out = phaseAt(t) === 'out';
  const settle = out ? ramp(t, POP_AT + 0.2, POP_END) : 0;
  return {
    nose: { x: p.x + fwd.x * rim, y: p.y + fwd.y * rim }, fwd, up, tall: 1, face: out ? 'grumpy' : 'alarm',
    ear: earFold(rim) + (out ? settle * earFlick(t) : 0.2 + 0.2 * Math.sin(t * 40)),
    fore: out ? BRACE * ramp(rim, 150, 320) : 0.3 * Math.sin(t * 34), hind: out ? 0.45 * (1 - settle) - 0.16 * settle * ramp(rim, 150, 320) : 0.3 * Math.cos(t * 34),
    tail: out ? 0.06 * Math.sin((2 * Math.PI * t) / 0.75) + 0.75 * (1 - settle) : 0.2 * Math.sin(t * 25) + 0.6 * ramp(rim, 450, 640), height: out ? 60 * (1 - settle) : null,
  };
}

export function mealPose(t: number): MealPose | null {
  const phase = phaseAt(t);
  if (phase === 'inside') return null;
  if (phase === 'ground') return onGround(t);
  return phase === 'air' ? inAir(t) : inMouth(t);
}

/** A point of the armadillo on screen: `a` along its axis from the nose, `h` up off it. */
export function mealPoint(m: MealPose, a: number, h: number): Pt {
  return { x: m.nose.x - m.fwd.x * a + m.up.x * h * m.tall, y: m.nose.y - m.fwd.y * a + m.up.y * h * m.tall };
}
