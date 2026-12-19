import { curveAt, type Key, lerp, ramp, window01 } from '../short';

/**
 * "Fits or not?": an African rock python tries to swallow a honey badger,
 * and the badger wins. Top down, on the Kalahari's red sand at golden hour.
 * No voice; the beats:
 *
 *   0     frame 1: the python's head up, the badger stood square in front of it
 *   0.85  the python draws back; 1.35 it strikes (1.62 the lips land on the badger's nose)
 *   2.0   the jaws open round its head; 2.3 / 3.0 / 3.7 the jaws walk on: three heaves, the neck swells
 *   4.2   a badger-shaped bulge, the hind legs scrabbling; it heaves and wriggles: the badger is NOT having it
 *   5.4   it backs out, tug by tug; the python is dragged back
 *   7.3   POP: the head is free; the python reels back, mouth agape; the badger shakes itself off
 *   7.9   it turns and (8.4) trots off right, unbothered; the python is left gaping, puzzled: "?"
 *   10.5  the mouth closes; the fact runs 10.3 to 15.2
 *   15.4  the badger trots back in from the right; 16.9 stood square: frame 1.
 */
export const LOOP_S = 18;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

export const STRIKE_AT = 1.35;
export const CONTACT_AT = 1.62;
export const HEAVES = [2.3, 3.0, 3.7] as const;
export const FIGHT_FROM = 4.2;
export const BACK_OUT_AT = 5.4;
export const POP_AT = 7.3;
export const TURN_AT = 7.9;
export const TROT_AT = 8.4;
export const GONE_AT = 9.9;
export const CLOSE_AT = 10.5;
export const RETURN_AT = 15.4;
export const STAND_AT = 16.9;

// ---------------------------------------------------------------- sizes

/** Screen px per art unit. */
export const PY_K = 3.6;
export const BD_K = 6;
/** The sand line both animals are on. */
export const LANE_Y = 800;

/**
 * The honey badger from above, facing +x, in art units from its frame's
 * centre: the nose at NOSE_A, the rump at RUMP_A, the tail's tip at TAIL_A.
 */
export const NOSE_A = 40;
export const RUMP_A = -27;
export const TAIL_A = -39;
export const BADGER_LEN = (NOSE_A - RUMP_A) * BD_K;

/** Half the badger's width, art units, at `a` art units back from its nose: a broad head, a broad low body with its forelegs out. */
const HALF: readonly (readonly [number, number])[] = [
  [0, 0], [1.5, 4], [6, 7], [16, 8], [22, 8.5], [26, 10], [32, 13], [40, 15], [49, 15.5], [57, 15], [63, 11.5], [67, 0],
];
export function badgerHalf(a: number): number {
  if (a <= 0 || a >= HALF[HALF.length - 1]![0]) return 0;
  for (let i = 1; i < HALF.length; i++) {
    const [a1, h1] = HALF[i]!;
    if (a > a1) continue;
    const [a0, h0] = HALF[i - 1]!;
    return lerp(h0, h1, (a - a0) / (a1 - a0));
  }
  return 0;
}

// ---------------------------------------------------------------- the badger

export const BADGER_X = 810;
/** Where the badger's nose is when it stands (facing the python). */
export const NOSE_X = BADGER_X - NOSE_A * BD_K;
/** The python's lip at rest (frame 1): this far in front of its head's origin (see python.ts). */
export const LIP_REST = 480;

/** How far the badger has backed away to the right while it works free. */
const backStep = (t: number): number => 82 * ramp(t, BACK_OUT_AT + 0.3, POP_AT - 0.05);
const OFF_RIGHT = 1420;

export interface BadgerState {
  readonly x: number;
  readonly y: number;
  /** Radians: PI faces the python (left), 0 faces right. */
  readonly rot: number;
  readonly pose: 'stand' | 'walk0' | 'walk1' | 'run0' | 'run1' | 'bite';
  /** Squash and stretch along its body, 1 at rest. */
  readonly stretch: number;
}

const stride = (t: number, rate: number): 0 | 1 => (Math.floor(t * rate * 2) % 2 === 0 ? 0 : 1);
const WALK = 4.6;
const SCRABBLE = 6;

export function badgerAt(t: number): BadgerState {
  const u = wrap(t);
  let x = BADGER_X;
  let y = LANE_Y;
  let rot = Math.PI;
  let pose: BadgerState['pose'] = 'stand';
  let stretch = 1;
  if (u >= CONTACT_AT - 0.18 && u < POP_AT) {
    // Planted, then scrabbling: the python is hauling at it, it is hauling back.
    const fight = u >= FIGHT_FROM && u < POP_AT;
    pose = u < CONTACT_AT + 0.4 ? 'bite' : stride(u, fight ? 7 : SCRABBLE) === 0 ? 'run0' : 'run1';
    x = BADGER_X + backStep(u);
    const wild = window01(u, FIGHT_FROM, POP_AT - 0.1, 0.25);
    y += wild * 5 * Math.sin(u * 53) + 3 * Math.sin(u * 37) * window01(u, 2.0, 4.9, 0.3);
    rot += wild * 0.045 * Math.sin(u * 41);
    // Each heave drags it a little towards the python, which it wins back.
    for (const h of HEAVES) x -= 9 * window01(u, h - 0.05, h + 0.55, 0.2);
    stretch = 1 + 0.03 * wild * Math.sin(u * 47);
  } else if (u >= POP_AT && u < TURN_AT) {
    // Shaking itself off, front to back.
    x = BADGER_X + backStep(POP_AT);
    const s = u - POP_AT;
    rot += 0.16 * Math.sin(s * 36) * (1 - ramp(s, 0, 0.6));
    stretch = 1 + 0.045 * Math.sin(s * 40) * (1 - ramp(s, 0, 0.6));
    pose = 'stand';
  } else if (u >= TURN_AT && u < TROT_AT) {
    // Turns on the spot to face away, nose swinging up and round.
    x = BADGER_X + backStep(POP_AT) + 14 * ramp(u, TURN_AT, TROT_AT);
    rot = Math.PI + (0 - Math.PI) * ramp(u, TURN_AT, TROT_AT);
    y = LANE_Y - 34 * Math.sin(Math.PI * ramp(u, TURN_AT, TROT_AT));
    pose = stride(u, WALK) === 0 ? 'walk0' : 'walk1';
  } else if (u >= TROT_AT && u < GONE_AT) {
    const s = ramp(u, TROT_AT, GONE_AT);
    x = lerp(BADGER_X + backStep(POP_AT) + 14, OFF_RIGHT, s * s * 0.25 + s * 0.75);
    rot = 0;
    y = LANE_Y + 2 * Math.sin(u * 14);
    pose = stride(u, WALK * 1.15) === 0 ? 'walk0' : 'walk1';
  } else if (u >= GONE_AT && u < RETURN_AT) {
    x = OFF_RIGHT;
    rot = 0;
  } else if (u >= RETURN_AT && u < STAND_AT) {
    const s = ramp(u, RETURN_AT, STAND_AT);
    x = lerp(OFF_RIGHT, BADGER_X, 1 - (1 - s) ** 1.6);
    y = LANE_Y + 2 * Math.sin(u * 14);
    pose = stride(u, WALK) === 0 ? 'walk0' : 'walk1';
  }
  return { x, y, rot, pose, stretch };
}

// ---------------------------------------------------------------- the python's lip

/**
 * Where the python's lip is on the sand line. Over the strike and the
 * swallow it is tied to the badger's nose (the lip is `ins` px along the
 * badger, so the lip leads), and from the pop on it is the python's own.
 */
export const MAX_INS = 330;
const LIP_KEYS: readonly Key[] = [
  { t: 0, at: LIP_REST, rate: 0 },
  { t: 0.85, at: LIP_REST, rate: 0 },
  { t: STRIKE_AT, at: LIP_REST - 42, rate: 0 },
  { t: CONTACT_AT, at: NOSE_X + 8, rate: 520 },
  { t: 2.0, at: NOSE_X + 80, rate: 40 },
  { t: 2.2, at: NOSE_X + 84, rate: 10 },
  { t: 2.6, at: NOSE_X + 160, rate: 40 },
  { t: 2.9, at: NOSE_X + 164, rate: 5 },
  { t: 3.3, at: NOSE_X + 235, rate: 40 },
  { t: 3.6, at: NOSE_X + 235, rate: 0 },
  { t: 4.0, at: NOSE_X + 300, rate: 40 },
  { t: FIGHT_FROM + 0.3, at: NOSE_X + MAX_INS, rate: 0 },
];
/** The python's lip over the fight and the badger backing out of it: dragged back, tug by tug. */
const DRAG_KEYS: readonly Key[] = [
  { t: FIGHT_FROM + 0.3, at: NOSE_X + MAX_INS, rate: 0 },
  { t: 4.9, at: NOSE_X + MAX_INS - 10, rate: 0 },
  { t: BACK_OUT_AT, at: NOSE_X + MAX_INS, rate: 0 },
  { t: 5.75, at: NOSE_X + 300, rate: -30 },
  { t: 6.0, at: NOSE_X + 295, rate: 0 },
  { t: 6.35, at: NOSE_X + 245, rate: -50 },
  { t: 6.6, at: NOSE_X + 250, rate: 0 },
  { t: POP_AT - 0.12, at: NOSE_X + 175, rate: -120 },
  { t: POP_AT, at: NOSE_X + 82, rate: -700 },
];
/** After the pop: reeling back, then slowly easing to rest. */
const RECOIL_KEYS: readonly Key[] = [
  { t: POP_AT, at: NOSE_X + 82, rate: -700 },
  { t: POP_AT + 0.35, at: 548, rate: 0 },
  { t: 8.4, at: 530, rate: 0 },
  { t: 11.8, at: LIP_REST + 16, rate: 0 },
  { t: 12.5, at: LIP_REST, rate: 0 },
  { t: LOOP_S, at: LIP_REST, rate: 0 },
];

/** The lip's x for the python's head to be set on. */
export function lipAt(t: number): number {
  const u = wrap(t);
  if (u >= POP_AT) return curveAt(RECOIL_KEYS, u).at;
  if (u >= FIGHT_FROM + 0.3) return curveAt(DRAG_KEYS, u).at;
  return curveAt(LIP_KEYS, u).at;
}

/** The badger's nose x while it faces the python (its pose is the lunge or the scrabble, never turned until it is free). */
const noseOf = (t: number): number => badgerAt(t).x - NOSE_A * BD_K;

/** How far along the badger the lips are, px: 0 before they land (and once it is free). */
export function insAt(t: number): number {
  const u = wrap(t);
  if (u >= POP_AT || u < CONTACT_AT) return 0;
  return Math.max(0, Math.min(BADGER_LEN, lipAt(u) - noseOf(u)));
}

/** How hard the bulge is wriggling, 0 .. 1: the badger fighting inside. */
export const wriggleAt = (t: number): number => window01(wrap(t), FIGHT_FROM + 0.05, POP_AT - 0.2, 0.3);

// ---------------------------------------------------------------- the python's mouth

export type HeadPose = 'shut' | 'strike' | 'open';
export function headPose(t: number): HeadPose {
  const u = wrap(t);
  if (u < STRIKE_AT - 0.05) return 'shut';
  if (u < CONTACT_AT + 0.12) return 'strike';
  if (u < CLOSE_AT) return 'open';
  if (u < CLOSE_AT + 0.28) return 'strike';
  return 'shut';
}

/** The head's turn about its origin (radians): thrashing in the fight, a puzzled tilt after. */
export function headTurn(t: number): number {
  const u = wrap(t);
  const fight = wriggleAt(u);
  let a = fight * 0.075 * Math.sin(u * 31);
  a += 0.11 * Math.sin(u * 2.3) * window01(u, POP_AT + 0.6, CLOSE_AT - 0.2, 0.5);
  return a;
}

/** When the tongue flicks (s): while the python waits, and while it puzzles. */
const FLICKS = [0.3, 0.62, 11.0, 11.35, 12.8, 13.15, 13.9, 14.25, 16.2, 16.55, 16.9, 17.25] as const;
export function tongue(t: number): number {
  const u = wrap(t);
  for (const s of FLICKS) if (u >= s && u < s + 0.24) return Math.sin(((u - s) / 0.24) * Math.PI);
  return 0;
}
