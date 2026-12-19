import type { SfxId } from '../../../src/audio/recipes';
import { clamp01, curveAt, type Key, ramp, smooth } from '../short';
import type { Pt } from '../sprites';
import { BRANCH, TREE_A, TREE_B } from './jungle';
import type { SnakePose } from './body';
import { TEMPO, WORDS, type Word } from './words';

/**
 * "This snake just jumped out of a TREE! … don't just watch the ground,
 * because": narrated, a pure function of time, every beat timed from the
 * words. A paradise flying snake seen from above, over the Rainforest's own
 * canopy (the game's art), in six moods:
 *
 *   0     frame 1: the snake leaping off a limb, a flat ribbon in an S-curve
 *         across the frame, canopy rushing under it, wind (hook)
 *   3.9   "Paradise tree snakes flatten their whole body into a ribbon…":
 *         close on the body, widening; a cross-section turns round → ribbon
 *   7.4   "…and glide, swimming through the air!": wide, a faster wave, air
 *         ripples trailing the crests
 *   9.42  "Over thirty feet, that's ten meters!": a cut to two crowns with a
 *         ruler between them, the snake crossing from one to the other
 *   12.0  "No wings, no problem.": a crow flapping hard, the snake sails by
 *   14.6  "So in the jungle… don't just watch the ground,": the camera dives
 *         through a gap in the canopy to the forest floor
 *   17.12 "because": a snake drops in from above and the camera swings up
 *         into frame 1's pose
 */
export const LOOP_S = 18;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

export const startOf = (i: number): number => WORDS[i]!.start / TEMPO;
export const endOf = (i: number): number => WORDS[i]!.end / TEMPO;
export const LAST_END = endOf(WORDS.length - 1);

export const W = { tree: 7, flying: 10, flatten: 14, ribbon: 20, swimming: 23, thirty: 28, feet: 29, ten: 31, meters: 32, no: 33, wings: 34, noAgain: 35, problem: 36, jungle: 40, ground: 45, because: 46 } as const;

/** The shot cuts, each in a gap of the voice. */
export const CUT = { measure: 9.42, bird: 12.0, dive: 14.5, drop: 17.0 } as const;

// ---------------------------------------------------------------- the words

/** How many words each caption line holds, in order. */
export const LINE_WORDS: readonly number[] = [3, 3, 2, 3, 2, 2, 3, 3, 2, 2, 2, 3, 3, 2, 2, 4, 3, 2, 1];
const FIRST = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

const FIRST_AHEAD = 0.06;
export const LINES: readonly Line[] = LINE_WORDS.map((n, i) => ({
  words: WORDS.slice(FIRST[i]!, FIRST[i]! + n),
  from: i === 0 ? 0 : startOf(FIRST[i]!) - FIRST_AHEAD,
  to: i + 1 < LINE_WORDS.length ? startOf(FIRST[i + 1]!) - FIRST_AHEAD : LOOP_S,
}));

export const CAPTION_MAX_WORDS = 4;
export const CAPTION_MAX_LETTERS = 18;

/** The caption line on screen at t and the word being said (-1 before its first). */
export function captionAt(t: number): { readonly line: Line; readonly word: number } {
  const u = wrap(t);
  const line = LINES.find((l) => u >= l.from && u < l.to) ?? LINES[LINES.length - 1]!;
  return { line, word: line.words.reduce((now, w, i) => (u >= w.start / TEMPO ? i : now), -1) };
}

// ---------------------------------------------------------------- the camera

/** The pivot the canopy and the floor zoom about. */
export const PIVOT: Pt = { x: 540, y: 1150 };
const WAVE_HZ = 14 / LOOP_S;
export const OMEGA = 2 * Math.PI * WAVE_HZ;

/** How far the camera has slid along the canopy strip, world px. */
export function camX(t: number): number {
  const u = wrap(t);
  if (u >= CUT.drop) return 0;
  if (u >= CUT.dive) return 2160;
  if (u >= CUT.bird) return curveAt([{ t: CUT.bird, at: 1900, rate: 70 }, { t: CUT.dive, at: 2160, rate: 0 }], u).at;
  if (u >= CUT.measure) return 1750;
  const keys: Key[] = [
    { t: 0, at: 0, rate: 0 }, { t: 0.9, at: 0, rate: 0 }, { t: 2.2, at: 500 }, { t: 3.7, at: 950 }, { t: 7.3, at: 1500 }, { t: CUT.measure, at: 1700, rate: 140 },
  ];
  return curveAt(keys, u).at;
}

/** The canopy's zoom about PIVOT: 1 for the whole story, the dive through the gap, and the swing back up. */
export function camZoom(t: number): number {
  const u = wrap(t);
  if (u < CUT.dive) return 1;
  if (u < CUT.drop) return 1 + 2.2 * smooth((u - CUT.dive) / 1.25);
  return 1 + 0.45 * (1 - smooth((u - 17.3) / 0.7));
}

/** How much of the forest floor shows over the canopy (1 = all of it). */
export function floorAlpha(t: number): number {
  const u = wrap(t);
  if (u < 15.45) return 0;
  if (u < 17.35) return ramp(u, 15.45, 15.95);
  return 1 - ramp(u, 17.35, 17.95);
}

export const floorZoom = (t: number): number => {
  const u = wrap(t);
  return 1 + 0.9 * (1 - smooth((u - 15.4) / 1.1)) * (u < 17 ? 1 : 0);
};

/** World px → screen px through the canopy camera. */
export function toScreen(t: number, p: Pt): Pt {
  const z = camZoom(t);
  const x = camX(t);
  return { x: (p.x - x - PIVOT.x) * z + PIVOT.x, y: (p.y - PIVOT.y) * z + PIVOT.y };
}

// ---------------------------------------------------------------- the snake

const phaseAt = (u: number): number => OMEGA * u + (u < CUT.drop ? 2.2 * Math.PI * ramp(u, 7.3, 9.2) : 0);

const pulse = (t: number, at: number, len = 0.32): number => (t >= at && t < at + len ? Math.sin(((t - at) / len) * Math.PI) ** 2 : 0);
const tongueAt = (u: number): number => Math.max(pulse(u, 1.9), pulse(u, 6.8), pulse(u, 11.85), pulse(u, 13.85), pulse(u, 17.3, 0.4) * 0);

const k = (t: number, at: number, rate?: number): Key => (rate === undefined ? { t, at } : { t, at, rate });

/** Frame 1's pose: the head at the top right, the tail still on the limb. */
export const FRAME_ONE = { x: 880, y: 470, heading: -0.5, amp: 150, scale: 1.35 } as const;

/** A critter crossing the forest floor in "watch the ground". */
export interface Walker {
  readonly kind: 'monitor' | 'gecko' | 'frog';
  readonly x: number;
  readonly y: number;
  readonly pose: number;
  readonly turn: number;
}

/** The floor's walkers at t (empty off the floor shot): a monitor lizard strolling across, a gecko scurrying back, a frog hopping. */
export function walkersAt(t: number): Walker[] {
  const u = wrap(t);
  if (u < 15.5 || u > 17.9) return [];
  const age = u - 15.5;
  const stride = Math.floor(age / 0.24) % 2;
  const hop = Math.sin(Math.max(0, age - 0.8) * 5);
  return [
    { kind: 'monitor', x: -230 + age * 560, y: 780 + 20 * Math.sin(age * 3), pose: stride, turn: 0.08 * Math.sin(age * 3.4) },
    { kind: 'gecko', x: 1300 - age * 520, y: 1010, pose: stride, turn: Math.PI },
    { kind: 'frog', x: 190, y: 640 - Math.max(0, hop) * 30, pose: hop > 0.4 ? 1 : 0, turn: 0.6 },
  ];
}

interface Track {
  readonly x: readonly Key[];
  readonly y: readonly Key[];
  readonly heading: readonly Key[];
  readonly scale: readonly Key[];
  readonly amp: readonly Key[];
  readonly flat: readonly Key[];
  readonly anchor: readonly Key[];
}
const at = (keys: readonly Key[], u: number): number => curveAt(keys, u).at;

const LEAP: Track = {
  x: [k(0, 880), k(1.0, 880), k(2.0, 890), k(3.6, 880), k(4.7, 900), k(7.3, 900), k(8.2, 800), k(CUT.measure, 790)],
  y: [k(0, 470), k(1.0, 470), k(1.6, 470), k(3.6, 640), k(4.7, 520), k(7.3, 520), k(8.2, 650), k(CUT.measure, 650)],
  heading: [k(0, -0.5), k(1.0, -0.5), k(1.8, -0.22), k(3.0, -0.1), k(4.7, -0.06), k(7.3, -0.06), k(8.3, 0), k(CUT.measure, 0.04)],
  scale: [k(0, 1.35), k(3.6, 1.35), k(4.6, 1.5), k(7.2, 1.5), k(8.0, 1), k(CUT.measure, 1)],
  amp: [k(0, 150), k(1.0, 150), k(2.2, 150), k(3.8, 150), k(4.7, 90), k(7.2, 90), k(7.9, 230), k(CUT.measure, 230)],
  flat: [k(0, 1.8), k(3.7, 1.8), k(4.5, 1.0), k(4.8, 1.0), k(6.3, 2.3), k(CUT.measure, 2.3)],
  anchor: [k(0, 1), k(0.9, 1), k(1.5, 0), k(CUT.measure, 0)],
};
const MEASURE: Track = {
  x: [k(CUT.measure, 330), k(10.0, 430), k(10.6, 570), k(11.2, 760), k(11.8, 930), k(CUT.bird, 940)],
  y: [k(CUT.measure, 700), k(10.0, 690), k(10.8, 690), k(11.4, 740), k(11.8, 790), k(CUT.bird, 800)],
  heading: [k(CUT.measure, 0.0), k(10.8, 0.04), k(11.8, 0.3), k(CUT.bird, 0.34)],
  scale: [k(CUT.measure, 0.85), k(CUT.bird, 0.85)],
  amp: [k(CUT.measure, 190), k(CUT.bird, 190)],
  flat: [k(CUT.measure, 2.2), k(CUT.bird, 2.2)],
  anchor: [k(CUT.measure, 0), k(CUT.bird, 0)],
};
const PAST: Track = {
  x: [k(CUT.bird, 520), k(13.4, 600), k(13.8, 760), k(14.15, 1200), k(14.5, 2100), k(14.75, 2500)],
  y: [k(CUT.bird, 470), k(13.4, 455), k(13.8, 430), k(14.15, 380), k(14.5, 330), k(14.75, 300)],
  heading: [k(CUT.bird, -0.03), k(13.8, -0.06), k(14.5, -0.12), k(14.75, -0.12)],
  scale: [k(CUT.bird, 1), k(14.75, 1)],
  amp: [k(CUT.bird, 160), k(14.75, 160)],
  flat: [k(CUT.bird, 2.2), k(14.75, 2.2)],
  anchor: [k(CUT.bird, 0), k(14.75, 0)],
};
const DROP: Track = {
  x: [k(CUT.drop, 900), k(LOOP_S, FRAME_ONE.x, 0)],
  y: [k(CUT.drop, -900), k(17.5, 0), k(17.85, 400), k(LOOP_S, FRAME_ONE.y, 0)],
  heading: [k(CUT.drop, 1.45), k(17.5, 0.9), k(LOOP_S, FRAME_ONE.heading, 0)],
  scale: [k(CUT.drop, 1.35), k(LOOP_S, 1.35)],
  amp: [k(CUT.drop, 150), k(LOOP_S, FRAME_ONE.amp, 0)],
  flat: [k(CUT.drop, 1.8), k(LOOP_S, 1.8)],
  anchor: [k(CUT.drop, 0), k(17.55, 0), k(LOOP_S, 1, 0)],
};

/** The snake's pose at t, or null while it is off screen (the camera is down on the floor). */
export function poseAt(t: number): SnakePose | null {
  const u = wrap(t);
  const tr = u < CUT.measure ? LEAP : u < CUT.bird ? MEASURE : u < 14.75 ? PAST : u >= CUT.drop ? DROP : null;
  if (!tr) return null;
  const tip = toScreen(u, BRANCH.tip);
  return {
    head: { x: at(tr.x, u), y: at(tr.y, u) },
    heading: at(tr.heading, u),
    scale: at(tr.scale, u),
    amp: at(tr.amp, u),
    phase: phaseAt(u),
    flat: at(tr.flat, u),
    anchor: Math.max(0, Math.min(1, at(tr.anchor, u))),
    anchorAt: tip,
    tongue: tongueAt(u),
  };
}

/** How high the snake is above what is under it: where its shadow falls (full-size px) and how dark. */
export function shadowAt(t: number): { dx: number; dy: number; alpha: number } {
  const u = wrap(t);
  if (u >= CUT.drop) return { dx: 190 + 120 * (1 - ramp(u, 17.0, 17.95)), dy: 300 + 160 * (1 - ramp(u, 17.0, 17.95)), alpha: 0.3 };
  return { dx: 190, dy: 300, alpha: 0.3 };
}

// ---------------------------------------------------------------- the other things on screen

/** 0 round .. 1 a full ribbon: the body's flatness as the cross-section shows it. */
export const ribbonness = (t: number): number => clamp01((at(LEAP.flat, wrap(t)) - 1) / 1.2);

/** The cross-section bubble: in with "Paradise", out after "ribbon…". */
export const insetAlpha = (t: number): number => {
  const u = wrap(t);
  return Math.min(ramp(u, 3.9, 4.15), 1 - ramp(u, 7.6, 7.85));
};
/** What it says: "round" until the ribbon's there, then the word "ribbon". */
export const insetLabel = (t: number): string => (ribbonness(t) < 0.5 ? 'round' : 'ribbon');

/** The air streaking past at the leap and when "FLYING!" comes (0..1). */
export const streaksAt = (t: number): number => {
  const u = wrap(t);
  return Math.max(0.7 * (1 - ramp(u, 2.4, 3.2)), 0.7 * ramp(u, 17.3, 17.9), ramp(u, startOf(W.flying) - 0.15, startOf(W.flying) + 0.2) * (1 - ramp(u, 3.8, 4.1)));
};

/** The ripples riding the snake's wave in "swimming through the air" (0..1). */
export const ripplesAt = (t: number): number => {
  const u = wrap(t);
  return ramp(u, startOf(W.swimming) - 0.6, startOf(W.swimming) - 0.1) * (1 - ramp(u, CUT.measure - 0.3, CUT.measure));
};

/** The ruler, its chips ("30+ ft", "10 m") and the whoosh into the shot. */
export const rulerAlpha = (t: number): number => {
  const u = wrap(t);
  return Math.min(ramp(u, CUT.measure, CUT.measure + 0.25), 1 - ramp(u, CUT.bird - 0.2, CUT.bird));
};
export const feetChip = (t: number): number => ramp(wrap(t), startOf(W.thirty) - 0.1, startOf(W.thirty) + 0.12) * (wrap(t) < CUT.bird ? 1 : 0);
export const metersChip = (t: number): number => ramp(wrap(t), startOf(W.ten) - 0.08, startOf(W.ten) + 0.12) * (wrap(t) < CUT.bird ? 1 : 0);
/** Where the ruler sits on screen (the measuring shot's camera is still: crowns A and B at x 250 and 930). */
export const RULER = {
  a: { x: TREE_A.x - 1750, y: 1030 },
  b: { x: TREE_B.x - 1750, y: 1030 },
} as const;

export interface Bird {
  readonly x: number;
  readonly y: number;
  /** The wing pose: 0 up, 1 down. */
  readonly flap: number;
  readonly tilt: number;
}

/** The crow flapping hard beside the snake, dropping behind (null off its shot). */
export function birdAt(t: number): Bird | null {
  const u = wrap(t);
  if (u < CUT.bird || u > 14.8) return null;
  const x = curveAt([k(CUT.bird, 760), k(13.2, 640), k(14.0, 460), k(14.8, 120)], u).at;
  const y = curveAt([k(CUT.bird, 900), k(13.2, 880), k(14.0, 940), k(14.8, 1010)], u).at + 16 * Math.sin(u * 13);
  return { x, y, flap: Math.sin(u * 2 * Math.PI * 5) > 0 ? 1 : 0, tilt: 0.08 * Math.sin(u * 7) - 0.12 };
}

/** The "?!" over the crow as the snake says no problem (0..1). */
export const puzzledAt = (t: number): number => {
  const u = wrap(t);
  return Math.min(ramp(u, startOf(W.noAgain), startOf(W.noAgain) + 0.15), 1 - ramp(u, 14.35, 14.55));
};

/** Leaves the leap shakes off the limb, flung back as the tail lets go (0 before, then each leaf's age). */
export const LEAF_AT = 0.95;

export const CREDIT_TEXT = 'InkSnake · 16bit.ink';

// ---------------------------------------------------------------- the sound

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}
const cue = (id: SfxId, t: number, pitch = 1, gain = 0.2, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** The game's own effects, quiet under the voice, a different mood each beat. */
export const SOUNDS: readonly SoundCue[] = [
  cue('squeeze', 0.9, 1.4, 0.12, -0.3),
  cue('appear', startOf(W.flying), 1.5, 0.14),
  cue('tick', startOf(W.flatten), 1.2, 0.14),
  cue('tick', startOf(W.flatten) + 0.4, 1.3, 0.12),
  cue('appear', startOf(W.ribbon), 1.1, 0.12),
  cue('squeeze', startOf(W.swimming), 1.6, 0.1, 0.2),
  cue('squeeze', startOf(W.swimming) + 0.35, 1.7, 0.1, -0.2),
  cue('tick', CUT.measure + 0.2, 0.9, 0.2),
  cue('tick', startOf(W.thirty), 1.1, 0.16),
  cue('appear', startOf(W.thirty) + 0.1, 1.3, 0.14),
  cue('tick', startOf(W.ten), 1.2, 0.16),
  cue('win', startOf(W.meters) + 0.15, 1.3, 0.12),
  cue('flap', 12.1, 1.1, 0.16, 0.3),
  cue('flap', 12.45, 1.1, 0.16, 0.3),
  cue('flap', 12.85, 1.15, 0.15, 0.3),
  cue('flap', 13.25, 1.15, 0.14, 0.3),
  cue('flap', 13.65, 1.2, 0.14, 0.3),
  cue('caw', 13.78, 1.1, 0.12, -0.3),
  cue('miss', 14.12, 0.9, 0.22),
  cue('click', 14.55, 0.8, 0.18),
  cue('dive', CUT.drop + 0.05, 0.9, 0.24),
  cue('bump', 17.88, 0.7, 0.2),
];

/** Effects the game doesn't have, synthesized in audio.ts. */
export type SynthId = 'wind' | 'whoosh';
export interface SynthCue {
  readonly id: SynthId;
  readonly t: number;
  readonly len: number;
  readonly gain: number;
}
const syn = (id: SynthId, t: number, len: number, gain: number): SynthCue => ({ id, t, len, gain });

export const SYNTHS: readonly SynthCue[] = [
  syn('wind', 0, 3.7, 0.06),
  syn('whoosh', 0.85, 1.0, 0.12),
  syn('whoosh', startOf(W.flying), 0.7, 0.12),
  syn('wind', 7.6, 1.7, 0.05),
  syn('whoosh', CUT.measure - 0.1, 0.4, 0.12),
  syn('whoosh', CUT.bird - 0.1, 0.4, 0.1),
  syn('whoosh', 14.05, 0.6, 0.14),
  syn('whoosh', CUT.dive + 0.1, 1.4, 0.09),
  syn('wind', 15.9, 1.2, 0.03),
  syn('whoosh', 17.05, 0.9, 0.14),
  syn('whoosh', 17.45, 0.55, 0.12),
];

/** Every value the picture is drawn from at t, by name (the loop test compares the first frame with the end). */
export function stateAt(t: number): Readonly<Record<string, number>> {
  const p = poseAt(t);
  return {
    camX: camX(t), zoom: camZoom(t), floor: floorAlpha(t),
    hx: p?.head.x ?? -1, hy: p?.head.y ?? -1, heading: p?.heading ?? 0, scale: p?.scale ?? 0, amp: p?.amp ?? 0,
    flat: p?.flat ?? 0, anchor: p?.anchor ?? 0, tongue: p?.tongue ?? 0,
    walkers: walkersAt(t).length, inset: insetAlpha(t), streaks: streaksAt(t), ripples: ripplesAt(t), ruler: rulerAlpha(t), puzzled: puzzledAt(t),
  };
}
