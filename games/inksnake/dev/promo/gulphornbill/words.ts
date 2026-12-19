import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, GULP_AT, HEAVES, LOOP_S, seam, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "Bigger!", captions (with "fits or not?" and the fact), and its sound cues. */

/** Pops up: 0 hidden .. 1, overshooting, gone after `hold` s. */
function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The hornbill's "!", from the moment it hears the python, up over the seam. */
export const alarmAt = (t: number): number => pop(seam(t) - (SPOT_AT - LOOP_S), LOOP_S - SPOT_AT + 0.7);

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

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

/**
 * "fits or not?" is up from frame 1 (its window runs past LOOP_S and wraps) to
 * about 1.3 s, high in the safe area and clear of the jaws; "how did THAT fit"
 * lands on the gulp. The fact line (rhinoceros hornbill nesting: the female
 * seals herself into a tree cavity with mud, the male feeds her through a slit;
 * National Parks Singapore worksheet, Animal Diversity Web) sits over the crawl.
 */
export const FITS_OR_NOT: Caption = { text: 'fits or not?', y: 376, size: 116, from: -0.35, to: 1.3 };
export const FACT_LINES = ['female hornbills seal themselves', 'in a tree hole with mud to nest'] as const;
export const CAPTIONS: readonly Caption[] = [
  FITS_OR_NOT,
  { text: 'that’s a whole HORNBILL', y: 382, size: 104, from: 1.6, to: 4.3 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 7.9 },
  { text: FACT_LINES[0], y: 352, size: 84, from: 8.5, to: 11.05 },
  { text: FACT_LINES[1], y: 440, size: 84, from: 8.5, to: 11.05 },
];
const CAPTION_FADE = 0.12;

/** A caption whose window starts before 0 wraps round the loop point: it shows at the loop's end too. */
export const captionAlpha = (c: Caption, t: number): number => (c.from < 0 ? window01(seam(t), c.from, c.to, CAPTION_FADE) : window01(t, c.from, c.to, CAPTION_FADE));

/** Where the credit sits: inside the clear area, in every frame. */
export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', x: 800, y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });
/** The hornbill's honk: the game's crow call pitched down. */
const honk = (t: number, gain: number, pitch = 0.8): SoundCue => cue('caw', t, pitch, gain, -0.2);

export const SOUNDS: readonly SoundCue[] = [
  honk(0.04, 0.9),
  ...[0.1, 0.27, 0.44, 0.61, 0.78, 0.95].map((t, i) => cue('flap', t, 1 - i * 0.03, 0.55, -0.2)),
  cue('bump', BITE_AT, 0.6, 0.85),
  ...HEAVES.map((h) => cue('squeeze', h, 0.72, 0.85)),
  ...HEAVES.map((h) => cue('gulp', h + 0.1, 0.55, 0.7)),
  honk(2.35, 0.45, 0.7),
  cue('squeeze', 4.2, 0.6, 0.7),
  cue('gulp', SLURP_AT, 0.85, 0.9),
  cue('gulp', SLURP_AT + 0.14, 1.05, 0.7),
  cue('swallow', GULP_AT, 0.75, 1),
  cue('bump', GULP_AT, 0.45, 0.85),
  cue('grown', SPURT, 1, 0.8),
  cue('steps', 7, 0.8, 0.45, 0.1),
  ...[9.3, 9.9, 10.5].map((t) => cue('nip', t, 1.2, 0.35, -0.3)),
  cue('appear', 11, 1, 0.45, -0.2),
  cue('appear', SPOT_AT, 1.3, 0.6, -0.2),
  honk(SPOT_AT + 0.05, 0.75, 0.85),
  cue('strike', STRIKE_AT, 0.9, 1),
  ...[11.62, 11.79, 11.96].map((t) => cue('flap', t, 0.95, 0.5, -0.2)),
];
