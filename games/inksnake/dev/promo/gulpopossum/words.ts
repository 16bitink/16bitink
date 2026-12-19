import type { SfxId } from '../../../src/audio/recipes';
import { ramp } from '../short';
import { BITE_AT, FREEZE_AT, GULP_AT, HEAVES, LOOP_S, NEXT_AT, REAR_AT, seam, SLURP_AT, SLURP_FROM, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "Bigger!", captions, and the sound cues. */

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The opossum's "!", from the moment it looks up, up over the seam. */
export const alarmAt = (t: number): number => pop(seam(t) - (SPOT_AT - LOOP_S), LOOP_S - SPOT_AT + 0.85);

export interface FloatText {
  readonly rise: number;
  readonly alpha: number;
}

function float(since: number, life: number): FloatText | null {
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}

export const biggerAt = (t: number): FloatText | null => float(t - SPURT, 0.9);

/** The captions are set in the handwriting face, the 'cartoon' face. */

export interface Caption {
  readonly lines: readonly string[];
  /** The first line's baseline, and the type size (shrunk to fit the width). */
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
  /** Fades in and out over this long; 0 when it simply stands on the seam. */
  readonly fadeIn: number;
  readonly fadeOut: number;
}

/** The question on frame 1, which comes back before the loop ends so the last frame is frame 1. */
export const QUESTION = 'fits or not?';
const QUESTION_Y = 440;
const QUESTION_SIZE = 210;
const FACT_SIZE = 124;

export const CAPTIONS: readonly Caption[] = [
  { lines: [QUESTION], y: QUESTION_Y, size: QUESTION_SIZE, from: -1, to: 1.6, fadeIn: 0, fadeOut: 0.2 },
  { lines: ['9 lb (4 kg) opossum'], y: QUESTION_Y, size: 140, from: 1.75, to: 3.3, fadeIn: 0.12, fadeOut: 0.12 },
  { lines: ['14 ft (4.3 m) python'], y: QUESTION_Y, size: 140, from: 3.4, to: 4.8, fadeIn: 0.12, fadeOut: 0.12 },
  { lines: ['FITS!'], y: QUESTION_Y + 70, size: 270, from: GULP_AT + 0.15, to: 6.4, fadeIn: 0.1, fadeOut: 0.15 },
  { lines: ['opossums shrug off', 'rattlesnake venom…'], y: QUESTION_Y - 20, size: FACT_SIZE, from: 6.6, to: 8.5, fadeIn: 0.15, fadeOut: 0.12 },
  { lines: ['pythons don’t even', 'use venom'], y: QUESTION_Y - 20, size: FACT_SIZE, from: 8.6, to: 10.6, fadeIn: 0.15, fadeOut: 0.12 },
  { lines: [QUESTION], y: QUESTION_Y, size: QUESTION_SIZE, from: 10.9, to: LOOP_S + 1, fadeIn: 0.25, fadeOut: 0 },
];

/** Time within the loop, with the first question standing on frame 1 (from < 0 reads as "before the start"). */
export function captionAlpha(c: Caption, t: number): number {
  const fin = c.fadeIn > 0 ? ramp(t, c.from, c.from + c.fadeIn) : t >= c.from ? 1 : 0;
  const fout = c.fadeOut > 0 ? 1 - ramp(t, c.to - c.fadeOut, c.to) : t <= c.to ? 1 : 0;
  return Math.min(fin, fout);
}

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** A hiss: the game's growl, high and short. */
const hiss = (t: number, gain: number): SoundCue => ({ id: 'growl', t, pitch: 1.5, gain, pan: -0.2 });
const squeak = (t: number, pitch: number, gain: number): SoundCue => ({ id: 'squeak', t, pitch, gain, pan: -0.2 });
/** Little paws scrabbling on the grass. */
const scrabble = (t: number): SoundCue[] => [0, 1, 2, 3].map((i) => ({ id: 'steps', t: t + i * 0.09, pitch: 2 + 0.1 * i, gain: 0.4, pan: -0.25 }));

export const SOUNDS: readonly SoundCue[] = [
  hiss(0.04, 0.7),
  { id: 'bump', t: BITE_AT, pitch: 0.65, gain: 0.95, pan: 0 },
  squeak(1.15, 0.9, 0.55),
  ...HEAVES.flatMap((h): SoundCue[] => [
    ...scrabble(h - 0.4),
    { id: 'squeeze', t: h, pitch: 0.75, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.55, gain: 0.8, pan: 0 },
  ]),
  squeak(3.05, 0.8, 0.45),
  { id: 'nip', t: SLURP_FROM, pitch: 0.75, gain: 0.5, pan: -0.2 },
  { id: 'gulp', t: SLURP_AT, pitch: 0.9, gain: 0.85, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.16, pitch: 1.1, gain: 0.6, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.75, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.5, gain: 0.85, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  { id: 'steps', t: 7, pitch: 0.8, gain: 0.45, pan: 0.1 },
  ...[0, 1, 2, 3, 4].map((i): SoundCue => ({ id: 'plop', t: NEXT_AT + (i + 1) / 2.2, pitch: 1.3, gain: 0.32, pan: -0.4 + i * 0.05 })),
  { id: 'steps', t: REAR_AT + 0.05, pitch: 0.7, gain: 0.35, pan: 0.2 },
  { id: 'appear', t: SPOT_AT, pitch: 1.2, gain: 0.6, pan: -0.2 },
  hiss(FREEZE_AT + 0.1, 0.6),
  { id: 'strike', t: STRIKE_AT, pitch: 1, gain: 1, pan: 0 },
];

