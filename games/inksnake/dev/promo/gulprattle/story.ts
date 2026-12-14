import type { SfxId } from '../../../src/audio/recipes';
import { curveAt, type Key, lerp, ramp, window01 } from '../short';
import type { Pt } from '../sprites';
import { DRIFT, pathAt, PERIOD } from '../gulphen/path';
import { SW_LEN, swHalf } from './profile';

/**
 * "How did that fit a whole rattlesnake", chapter 3's dunes: the game's
 * California kingsnake (the Dunes' rival, which resists rattlesnake venom)
 * and the game's sidewinder. The gulppython short's beats with a meal that
 * stays wide awake: it thrashes in S-curves and its rattle buzzes the whole
 * way down, the rattle going in last, and buzzing on inside:
 *
 *   0     frame 1: the jaws gripping the sidewinder's snout, its rattle going
 *   0.75  the grip sets
 *   1.9   heave, 2.8 heave, 3.65 heave: the jaws walk on, the body is hauled in
 *   4.25  only the tail and the rattle are left, buzzing
 *   4.55  the last slurp
 *   4.9   GULP: the rattle goes in last; the jaws shut on a long lump
 *   5.05  "how did THAT fit"
 *   5.7   bzzz… the lump is still rattling (and again at 7.5 and 9.2)
 *   6.4   the camera pulls back; the kingsnake crawls on with its lump
 *   8.0   the next sidewinder slides in
 *   11.0  it lifts its head; 11.35 "!" and its rattle starts; 11.55 the strike, which is frame 1.
 *
 * No "+N" and no "Bigger!": the game gives the kingsnake no points for a
 * sidewinder (logic/chapters/dunes.ts KINGSNAKE.points is 0). The path and
 * camera are gulphen's (gulphen/path.ts): world units are screen px at frame
 * 1 over BASE_ZOOM.
 */
export const LOOP_S = 12;
/** The kingsnake doesn't grow on screen (the game doesn't score this meal). */
export const GROW = 1;

export const BITE_AT = 0.75;
export const HEAVES = [1.9, 2.8, 3.65] as const;
export const KICK_AT = 4.25;
export const SLURP_AT = 4.55;
export const GULP_AT = 4.9;
export const NEXT_AT = 8;
export const LOOK_UP_AT = 11;
export const SPOT_AT = 11.35;
export const STRIKE_AT = 11.55;
/** The muffled rattling from inside the lump: [start, seconds]. */
export const BUZZES: readonly (readonly [number, number])[] = [[5.75, 0.8], [7.55, 1.15], [9.25, 0.75]];

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** Seam time: seconds from the loop point, negative just before it. */
export const seam = (t: number): number => (t > LOOP_S / 2 ? t - LOOP_S : t);

// ---------------------------------------------------------------- sizes

export const NECK_W = 122;
export const BODY_LEN = 3400;
export const JAW = 300;
const SKIN = 8;

/** The rim where frame 1 finds the jaws: round the snout just in front of the heat pit, the eye and horn outside the lips. */
export const RIM_0 = 28;
/** How far the lips have bitten into the snout on frame 1 and through the bite (a third of a gape that only rings it), till the jaws start walking. */
export const GRIP = 0.38;
const STRIKE_GAPE = 135;
/** Where the head is when the gulp is done, and the rim on the sidewinder then (the lump lies 300 behind the head). */
const HEAD_FULL = 340;
export const RIM_FULL = SW_LEN + 300;
const WAIT_RIM = -190;

// ---------------------------------------------------------------- the head along the path

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 40 },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: HEAD_FULL, rate: 0 },
  { t: 7.4, at: HEAD_FULL + 300 },
  { t: 10.1, at: PERIOD + WAIT_RIM - 110 },
  { t: 11, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
const BITE: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 40 },
  { t: BITE_AT, at: RIM_0 + 40, rate: 0 },
];

/** Where the rim of the mouth is along the path. */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  if (t >= 6.5) return curveAt(CRAWL, t).at;
  let r = curveAt(BITE, t).at;
  r += 40 * ramp(t, HEAVES[0], HEAVES[0] + 0.25) + 40 * ramp(t, HEAVES[1], HEAVES[1] + 0.25) + 40 * ramp(t, HEAVES[2], HEAVES[2] + 0.25);
  for (const h of HEAVES) r -= 6 * window01(t, h - 0.45, h + 0.1, 0.25);
  r += 20 * ramp(t, SLURP_AT, GULP_AT - 0.05);
  return r + (HEAD_FULL - RIM_0 - 200) * ramp(t, GULP_AT - 0.05, GULP_AT + 0.1);
}

/** How far the sidewinder has been hauled back along the path towards the kingsnake: each heave drags it in. */
const SLIDES: readonly (readonly [number, number, number])[] = [
  [0.35, BITE_AT + 0.1, 40], [HEAVES[0], HEAVES[0] + 0.45, 330], [HEAVES[1], HEAVES[1] + 0.45, 350], [HEAVES[2], HEAVES[2] + 0.45, 300],
  [3.95, KICK_AT, 60], [SLURP_AT, GULP_AT - 0.1, 140], [GULP_AT - 0.1, GULP_AT + 0.15, 260],
];
export const slide = (t: number): number => SLIDES.reduce((s, [a, b, n]) => s + n * ramp(t, a, b), 0);

/** The rim on the sidewinder: where the lips are along it. Stays put once it's whole inside. */
export const mealRim = (t: number): number => (t < GULP_AT + 0.4 ? Math.min(RIM_FULL, headU(t) + slide(t)) : RIM_FULL);

export function jawWalk(t: number): number {
  return 18 * Math.sin(2 * Math.PI * 1.1 * t) * window01(t, 0.9, GULP_AT - 0.2, 0.3);
}

/** The gape when there's nothing to open round: wide for the strike (shutting on the snout at the loop point), two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  if (u >= -0.65 && u < 0) return STRIKE_GAPE * Math.min(ramp(u, -0.65, -0.32), 1 - ramp(u, -0.24, 0));
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 24 * Math.sin((Math.PI * (t - c)) / 0.2));
  return open;
}

export interface JawFrame {
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  readonly reach: number;
}

/** Squeezed in the kingsnake's gut, the lump is a little shallower than the sidewinder lying out (about 1.3 times the neck at its deepest). */
const LUMP = 0.83;
const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const skinned = (a: number): number => swHalf(a) + (swHalf(a) > 0 ? SKIN : 0);

/** The body's half depth at sidewinder place `a`, for a meal scaled `size`: the stretched skin runs on a little ahead of the thick part. */
/** The meal's skinned depth evened out along it, so its head, neck and body make one smooth lump through the skin. */
const evened = (a: number): number => {
  let m = 0;
  for (let k = -4; k <= 4; k++) m = Math.max(m, skinned(a + 55 * k) * (1 - 0.025 * Math.abs(k)));
  return m;
};
export const swell = (a: number, size: number): number => smoothMax(NECK_W / 2, LUMP * size * smoothMax(evened(a), 0.9 * skinned(a + 150)));

/** Behind the hinge the swallowed sidewinder lies bunched up, its length packed into COMPRESS of the kingsnake's. */
const COMPRESS = 0.6;
const HINGE_D = 300;
/** The sidewinder's place `a` lying `d` behind the kingsnake's lips, with the lips at `rim` along it. */
export const swPlaceAt = (rim: number, d: number): number => rim - (d <= HINGE_D ? d : HINGE_D + (d - HINGE_D) / COMPRESS);
/** How far behind the lips sidewinder place `a` lies: swPlaceAt's inverse. */
export const lumpDepthOf = (rim: number, a: number): number => (rim - a <= HINGE_D ? rim - a : HINGE_D + (rim - a - HINGE_D) * COMPRESS);
export const PACKED = COMPRESS;

export const lumpSize = (t: number): number => {
  if (t >= 11.2) return 0;
  const s = t - GULP_AT;
  const pop = s > 0 ? 1 + 0.12 * Math.exp(-6 * s) * Math.sin(16 * s) : 1;
  // From nothing on frame 1 (as at the loop's end), so the seam matches.
  return pop * ramp(t, 0, 0.4) * (1 - ramp(t, 9.8, 11.2));
};

/** The rim the jaws close round: the meal in hand, or the next one as the strike lands on it. */
const jawRim = (t: number): number => (seam(t) < 0 && t > 8 ? headU(t) - PERIOD : t < GULP_AT + 0.4 ? mealRim(t) : SW_LEN + 900);

/** The lips' bite into the snout: clamped tight from the strike through the bite, letting go to ring the meal once the jaws walk. */
export const gripAt = (t: number): number => (t > LOOP_S / 2 ? GRIP : lerp(GRIP, 1, ramp(t, 0.7, 1.5)));

/** How much of the pink inside shows: none while the lips clamp the snout (it fills the mouth), all once they let go or open wide. */
export const insideShown = (t: number): number => Math.max(Math.min(1, freeGape(t) / 40), ramp(gripAt(t), GRIP, 1));

export function jawsAt(t: number): JawFrame {
  const rim = jawRim(t);
  const walk = jawWalk(t);
  const free = freeGape(t);
  const grip = gripAt(t);
  const tipTop = Math.max(free, grip * skinned(rim + walk));
  const tipBottom = Math.max(free * 1.05, grip * skinned(rim - walk));
  let reach = JAW;
  let hingeTop = NECK_W / 2;
  let hingeBottom = NECK_W / 2;
  const size = lumpSize(t);
  for (let i = 0; i < 3; i++) {
    const a = mealRim(t) - reach;
    hingeTop = swell(a, size);
    hingeBottom = swell(a, size);
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeBottom));
    reach = Math.sqrt(Math.max(JAW * JAW * 0.3, JAW * JAW - rise * rise));
  }
  return { tipTop, tipBottom, hingeTop, hingeBottom, reach };
}

export const sideView = (t: number): number => Math.max(1 - ramp(t, 6.45, 6.85), ramp(t, 10.8, 11.25));

export type EyeState = 'open' | 'squeeze' | 'happy';
/** Snakes have no eyelids: the kingsnake's eye stays open throughout. */
export const snakeEye = (_t: number): EyeState => 'open';

export function tongue(t: number): number {
  for (const s of [6.05, 6.32, 10.55, 10.85]) if (t >= s && t < s + 0.24) return Math.sin(((t - s) / 0.24) * Math.PI);
  return 0;
}

// ---------------------------------------------------------------- the rattle

/** How hard the rattle in view is buzzing, 0 .. 1: all the way down, cut off by the gulp; the next one starts when it spots the kingsnake. */
export function rattleAt(t: number): number {
  if (t < GULP_AT) return 1;
  return t >= NEXT_AT ? ramp(t, SPOT_AT - 0.05, SPOT_AT + 0.1) : 0;
}

/** The muffled buzzing inside the lump, 0 .. 1. */
export const muffledAt = (t: number): number => BUZZES.reduce((m, [a, d]) => Math.max(m, window01(t, a, a + d, 0.08)), 0);

/** The sidewinder's thrashing, 0 .. 1: hard while it's held and from the strike on; calm as the next one slides in. */
export function thrashAt(t: number): number {
  if (t < GULP_AT) return 1 - 0.5 * ramp(t, KICK_AT - 0.4, KICK_AT);
  return t >= NEXT_AT ? lerp(0.15, 1, ramp(t, SPOT_AT - 0.1, LOOP_S - 0.1)) : 0;
}

// ---------------------------------------------------------------- the camera

export const SCREEN_ANCHOR: Pt = { x: 540, y: 800 };

const pull = (t: number): number => ramp(t, 6.4, 8.2);
export const growth = (_t: number): number => 1;
const wide = (t: number): number => BASE_ZOOM * lerp(1, 0.72, Math.min(ramp(t, 4.95, 6.6), 1 - ramp(t, 10.5, 11.75)));

/** Screen px per world unit on frame 1. */
const BASE_ZOOM = 1.05;

export interface View {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

const C0 = { x: -120, y: 130 };
const camKeys = (pick: (p: Pt) => number): readonly Key[] => [
  { t: 0, at: pick(C0), rate: 0 },
  { t: BITE_AT, at: pick(C0) },
  { t: 3.9, at: pick({ x: -150, y: 130 }) },
  { t: 5.1, at: pick({ x: 60, y: 270 }) },
  { t: 6.5, at: pick({ x: 40, y: 250 }), rate: 0 },
  { t: 8.6, at: pick({ x: -1060, y: -130 }) },
  { t: 10.2, at: pick({ x: DRIFT.x - 140, y: DRIFT.y + 40 }) },
  { t: 11.75, at: pick({ x: C0.x + DRIFT.x, y: C0.y + DRIFT.y }), rate: 0 },
  { t: LOOP_S, at: pick({ x: C0.x + DRIFT.x, y: C0.y + DRIFT.y }), rate: 0 },
];
const CAM_X = camKeys((p) => p.x);
const CAM_Y = camKeys((p) => p.y);

export function viewAt(t: number): View {
  return { x: curveAt(CAM_X, t).at, y: curveAt(CAM_Y, t).at, zoom: (growth(t) * wide(t)) / GROW ** pull(t) };
}

export const toScreen = (v: View, p: Pt): Pt => ({ x: SCREEN_ANCHOR.x + (p.x - v.x) * v.zoom, y: SCREEN_ANCHOR.y + (p.y - v.y) * v.zoom });

export interface GroundLayer {
  readonly zoom: number;
  readonly x: number;
  readonly y: number;
  readonly alpha: number;
}

/**
 * The ground under the camera, world units to screen: the camera ends a loop
 * one DRIFT on from where it starts, so a second copy laid one DRIFT back
 * fades in over the wide shot (gulphen's groundAt, with no growth).
 */
export function groundAt(t: number): readonly [GroundLayer, GroundLayer] {
  const v = viewAt(t);
  const first = { zoom: v.zoom, x: SCREEN_ANCHOR.x - v.x * v.zoom, y: SCREEN_ANCHOR.y - v.y * v.zoom, alpha: 1 };
  const second = { ...first, x: first.x + DRIFT.x * v.zoom, y: first.y + DRIFT.y * v.zoom, alpha: ramp(t, 6.8, 10) };
  return [first, second];
}

export function shakeAt(t: number): Pt {
  const jolts = [{ at: BITE_AT, amp: 10 }, ...HEAVES.map((h) => ({ at: h + 0.1, amp: 9 })), { at: GULP_AT, amp: 20 }];
  return jolts.reduce<Pt>((sum, j) => {
    const s = t - j.at;
    if (s < 0 || s > 0.3) return sum;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    return { x: sum.x + amp * Math.sin(s * 120), y: sum.y + amp * 0.7 * Math.cos(s * 150) };
  }, { x: 0, y: 0 });
}

// ---------------------------------------------------------------- "!"

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The sidewinder's "!", from the moment it spots the kingsnake, up over the seam. */
export const alarmAt = (t: number): number => pop(seam(t) - (SPOT_AT - LOOP_S), LOOP_S - SPOT_AT + 0.85);

// ---------------------------------------------------------------- words and sounds

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

export const CAPTIONS: readonly Caption[] = [
  { text: 'that’s a whole rattlesnake', y: 382, size: 100, from: 0.2, to: 2.45 },
  { text: 'venom? no thanks', y: 382, size: 124, from: 2.6, to: 4.6 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 7.3 },
  { text: 'it’s still rattling…', y: 382, size: 120, from: 7.45, to: 10.6 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

export const SOUNDS: readonly SoundCue[] = [
  { id: 'nip', t: 0.05, pitch: 0.8, gain: 0.8, pan: -0.1 },
  { id: 'bump', t: BITE_AT, pitch: 0.6, gain: 0.9, pan: 0 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'squeeze', t: h, pitch: 0.75, gain: 0.8, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.55, gain: 0.75, pan: 0 },
    { id: 'steps', t: h + 0.12, pitch: 0.65, gain: 0.35, pan: -0.2 },
  ]),
  { id: 'gulp', t: SLURP_AT, pitch: 0.75, gain: 0.8, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.75, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.5, gain: 0.8, pan: 0 },
  { id: 'steps', t: 7, pitch: 0.8, gain: 0.4, pan: 0.1 },
  { id: 'steps', t: 8.4, pitch: 0.6, gain: 0.35, pan: -0.4 },
  { id: 'steps', t: 9.4, pitch: 0.6, gain: 0.35, pan: -0.3 },
  { id: 'appear', t: SPOT_AT, pitch: 1.3, gain: 0.6, pan: -0.2 },
  { id: 'strike', t: STRIKE_AT, pitch: 1, gain: 1, pan: 0 },
];

/** The rattle's buzz (audio.ts builds it from the game's noise bursts): loud from the "!" round the seam to the gulp, then muffled from inside. */
export interface RattleCue {
  readonly t: number;
  readonly dur: number;
  readonly gain: number;
  readonly muffled: boolean;
}

export const RATTLES: readonly RattleCue[] = [
  { t: SPOT_AT, dur: LOOP_S - SPOT_AT + GULP_AT - 0.02, gain: 0.95, muffled: false },
  ...BUZZES.map(([t, dur]): RattleCue => ({ t, dur, gain: 0.75, muffled: true })),
];

export const headPoint = (t: number): Pt => pathAt(headU(t));
