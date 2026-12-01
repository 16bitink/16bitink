import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, CRACK_AT, END_AT, GULP_AT, HEAVES, SHELL_UP_AT, SLURP_AT, SPIT_AT, SPURT, STRIKE_AT } from './story';

/** The short's text ("+36", "Bigger!", the captions, the comment badge, the credit) and its sound cues. */

export interface FloatText {
  readonly rise: number;
  readonly alpha: number;
}

function float(since: number, life: number): FloatText | null {
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}

/** A guineafowl egg scores 36 in the game (logic/chapters/savanna.ts). */
export const SCORE_TEXT = '+36';
export const scoreAt = (t: number): FloatText | null => float(t - GULP_AT - 0.05, 1.1);
export const biggerAt = (t: number): FloatText | null => float(t - SPURT, 0.9);

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

/** When the spat shell's caption shows. */
const PACKAGING = { from: SPIT_AT + 0.25, to: 8.45 } as const;

export const CAPTIONS: readonly Caption[] = [
  { text: 'that’s a whole egg', y: 382, size: 120, from: 0.2, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: SPIT_AT + 0.05 },
  { text: '…and returned', y: 362, size: 112, from: PACKAGING.from, to: PACKAGING.to },
  { text: 'the packaging', y: 472, size: 112, from: PACKAGING.from + 0.12, to: PACKAGING.to },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

/** Comment test A: Dewy's badge and its question, over the next egg's beat, gone well before the loop. */
export const BADGE = { text: 'what should it swallow next?', lines: ['what should it', 'swallow next?'], from: 9.6, to: 11, y: 350, size: 76, r: 76 } as const;
export const badgeAt = (t: number): number => {
  const since = t - BADGE.from;
  if (since < 0 || t > BADGE.to) return 0;
  const grow = since < 0.12 ? (since / 0.12) * 1.15 : 1 + 0.15 * Math.max(0, 1 - (since - 0.12) / 0.1);
  return grow * (1 - ramp(t, BADGE.to - 0.18, BADGE.to));
};

/** Where the credit sits: inside the clear area, in every frame. */
export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });
/** A shell knocked or cracked: the game's knock pitched up hard, a click on its front. */
const tok = (t: number, gain: number, pitch = 2.3): readonly SoundCue[] => [cue('bump', t, pitch, gain, -0.1), cue('nip', t, 0.42, gain * 0.45, -0.1)];

export const SOUNDS: readonly SoundCue[] = [
  cue('squeeze', 0.02, 0.9, 0.6),
  cue('bump', BITE_AT, 0.6, 0.8),
  ...tok(BITE_AT + 0.01, 0.5, 2.6),
  ...HEAVES.flatMap((h) => [cue('squeeze', h, 0.8, 0.85), cue('gulp', h + 0.1, 0.6, 0.75)]),
  cue('squeeze', END_AT, 1.1, 0.5),
  cue('gulp', SLURP_AT, 0.75, 0.85),
  cue('swallow', GULP_AT, 0.7, 1),
  cue('bump', GULP_AT, 0.45, 0.85),
  cue('grown', SPURT, 1, 0.8),
  // The crack inside the neck: a hard knock, a second, and a crunch.
  ...tok(CRACK_AT, 1.6, 2.1),
  ...tok(CRACK_AT + 0.08, 1.1, 2.7),
  cue('knot', CRACK_AT + 0.03, 1.6, 0.4),
  cue('gulp', CRACK_AT + 0.35, 0.5, 0.7),
  // The shell back up the neck and out.
  cue('squeeze', SHELL_UP_AT, 1.25, 0.6),
  cue('gulp', SPIT_AT - 0.12, 1.2, 0.6),
  cue('plop', SPIT_AT, 0.75, 0.9),
  cue('miss', SPIT_AT + 0.03, 1.3, 0.3),
  ...tok(SPIT_AT + 0.42, 0.8, 1.8),
  cue('steps', 7.9, 0.8, 0.45, 0.1),
  cue('steps', 9.2, 0.75, 0.4, -0.1),
  cue('appear', 9.6, 1.2, 0.45, -0.2),
  cue('strike', STRIKE_AT, 1, 1),
];
