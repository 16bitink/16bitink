import type { SfxId } from '../../../src/audio/recipes';
import { INK_ON_PAPER, type TextInk } from '../captions';
import { RED } from '../../../src/art/palette';
import { ramp } from '../short';
import { ALARM_AT, ARRIVE_AT, CONTACT_AT, FACT_FROM, FACT_TO, HEAVES, LOOP_S, NOPE_AT, ROLL_AT, SPIT_AT, UNROLL_AT } from './story';

/** The short's captions, fact line and sound cues. */

export interface Caption {
  readonly lines: readonly string[];
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
  readonly fadeIn: number;
  readonly fadeOut: number;
  /** Ink and halo. */
  readonly ink: TextInk;
  /** Tilt, radians. */
  readonly tilt: number;
}

export const QUESTION = 'fits or not?';

/** The question stands on frame 1 and comes back before the loop ends, so the last frame is frame 1. */
export const CAPTIONS: readonly Caption[] = [
  { lines: [QUESTION], y: 400, size: 150, from: -1, to: ROLL_AT + 0.1, fadeIn: 0, fadeOut: 0.2, ink: INK_ON_PAPER, tilt: 0 },
  { lines: ['it fits…', 'kind of'], y: 380, size: 110, from: CONTACT_AT + 0.4, to: HEAVES[2] + 0.9, fadeIn: 0.15, fadeOut: 0.15, ink: INK_ON_PAPER, tilt: 0 },
  { lines: ['NOPE'], y: 440, size: 200, from: NOPE_AT, to: UNROLL_AT + 0.9, fadeIn: 0.05, fadeOut: 0.25, ink: { fill: RED, halo: '#fffaf0' }, tilt: -0.09 },
  { lines: ['A hedgehog has', 'about 5,000 spines'], y: 540, size: 84, from: FACT_FROM, to: FACT_TO, fadeIn: 0.2, fadeOut: 0.25, ink: INK_ON_PAPER, tilt: 0 },
  { lines: [QUESTION], y: 400, size: 150, from: ARRIVE_AT + 0.2, to: LOOP_S + 1, fadeIn: 0.25, fadeOut: 0, ink: INK_ON_PAPER, tilt: 0 },
];

export function captionAlpha(c: Caption, t: number): number {
  const fin = c.fadeIn > 0 ? ramp(t, c.from, c.from + c.fadeIn) : t >= c.from ? 1 : 0;
  const fout = c.fadeOut > 0 ? 1 - ramp(t, c.to - c.fadeOut, c.to) : t <= c.to ? 1 : 0;
  return Math.min(fin, fout);
}

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const squeak = (t: number, pitch: number, gain: number): SoundCue => ({ id: 'squeak', t, pitch, gain, pan: 0.3 });

export const SOUNDS: readonly SoundCue[] = [
  { id: 'appear', t: ALARM_AT, pitch: 1.4, gain: 0.6, pan: 0.2 },
  squeak(ROLL_AT + 0.1, 1.5, 0.6),
  { id: 'bump', t: ROLL_AT + 0.4, pitch: 1.2, gain: 0.45, pan: 0.2 },
  { id: 'strike', t: 1.55, pitch: 1, gain: 1, pan: -0.1 },
  { id: 'bump', t: CONTACT_AT, pitch: 0.7, gain: 0.9, pan: 0 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'squeeze', t: h, pitch: 0.8, gain: 0.8, pan: 0 },
    { id: 'gulp', t: h + 0.1, pitch: 0.6, gain: 0.8, pan: 0 },
    squeak(h + 0.5, 1.7, 0.4),
  ]),
  { id: 'hurt', t: 5.9, pitch: 1.3, gain: 0.35, pan: 0 },
  { id: 'miss', t: SPIT_AT, pitch: 0.8, gain: 0.9, pan: 0 },
  { id: 'dive', t: SPIT_AT + 0.02, pitch: 1.5, gain: 0.5, pan: 0.2 },
  { id: 'plop', t: SPIT_AT + 0.42, pitch: 0.8, gain: 0.8, pan: 0.3 },
  { id: 'plop', t: SPIT_AT + 0.66, pitch: 1.1, gain: 0.55, pan: 0.3 },
  { id: 'plop', t: SPIT_AT + 0.82, pitch: 1.5, gain: 0.4, pan: 0.3 },
  squeak(UNROLL_AT + 0.35, 1.2, 0.6),
  { id: 'steps', t: 10.6, pitch: 1.8, gain: 0.35, pan: 0.4 },
  { id: 'steps', t: 11.6, pitch: 1.8, gain: 0.3, pan: 0.5 },
  { id: 'steps', t: 14.6, pitch: 1.8, gain: 0.3, pan: 0.5 },
  { id: 'steps', t: 15.8, pitch: 1.8, gain: 0.35, pan: 0.2 },
  { id: 'appear', t: 16.2, pitch: 1.2, gain: 0.5, pan: -0.2 },
];
