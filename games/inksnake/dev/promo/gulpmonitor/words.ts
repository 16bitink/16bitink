import type { SfxId } from '../../../src/audio/recipes';
import { window01 } from '../short';
import { ENTER, GULP_AT, HEAVES, LOOP_S, OPEN_AT, SLURP } from './story';

/** The short's captions (Caveat, through drawTextLine like every gulp short), the fact, and the sound cues. */

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

/** "fits or not?" from just before the loop point (it wraps) to 1.5 s, so frame 1 carries it. */
export const FITS_OR_NOT: Caption = { text: 'fits or not?', y: 385, size: 130, from: ENTER[1] + 0.1 - LOOP_S, to: 1.5 };
export const FACT_LINES = ['Reticulated pythons are', 'the longest snakes on Earth:', 'up to 23 ft 8 in (7.22 m)'] as const;
export const FACT_FROM = 13.0;
export const FACT_TO = 19.0;

export const CAPTIONS: readonly Caption[] = [
  FITS_OR_NOT,
  { text: 'a whole LIZARD?!', y: 385, size: 116, from: 1.9, to: 3.9 },
  { text: 'no chewing', y: 385, size: 130, from: 4.1, to: 6.4 },
  { text: 'the tail goes last', y: 385, size: 112, from: 7.2, to: 10.0 },
  { text: 'how did THAT fit', y: 385, size: 132, from: GULP_AT + 0.15, to: 12.7 },
  ...FACT_LINES.map((text, i): Caption => ({ text, y: 1020 + i * 84, size: 80, from: FACT_FROM, to: FACT_TO })),
];
const FADE = 0.14;

export const captionAlpha = (c: Caption, t: number): number => Math.max(window01(t, c.from, c.to, FADE), window01(t - LOOP_S, c.from, c.to, FADE));

/** The credit comes in once the lizard is gone, after the payoff, so it never lies across the meal on frame 1. */
export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1248, size: 44 } as const;
export const creditAlpha = (t: number): number => window01(t, GULP_AT + 1.2, 19.4, 0.4);

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

export const SOUNDS: readonly SoundCue[] = [
  cue('growl', 0.05, 1.3, 0.4, 0.1),
  ...HEAVES.flatMap(([a, b], i): SoundCue[] => [
    cue('squeeze', a, 0.8, 0.8),
    cue('gulp', a + 0.3, 0.55 + 0.03 * i, 0.8),
    cue('bump', b - 0.1, 0.7, 0.5),
  ]),
  ...[0, 1, 2, 3, 4].map((i): SoundCue => cue('gulp', SLURP[0] + 0.2 + i * 0.42, 0.7 + 0.08 * i, 0.55 + 0.08 * i)),
  cue('swallow', GULP_AT, 0.8, 1),
  cue('bump', GULP_AT, 0.5, 0.85),
  cue('grown', 11.1, 1.3, 0.35),
  ...[2.6, 7.3, 13.4, 16.2].map((t, i): SoundCue => cue('plop', t, 1.3 + 0.1 * i, 0.3, -0.5)),
  ...Array.from({ length: 5 }, (_, i): SoundCue => cue('steps', ENTER[0] + 0.1 + i * 0.32, 0.9, 0.4, 0.1)),
  cue('appear', ENTER[1], 1.1, 0.55),
  cue('growl', ENTER[1] + 0.05, 1.3, 0.4, 0.1),
  cue('strike', OPEN_AT - 0.35, 0.8, 0.7),
];
