import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, CROAK_IN_AT, CROAKS, GULP_AT, HEAVES, HOP_TIMES, KICKS, LOOP_S, NEXT_CROAKS, seam, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "croak!", "+12", "Bigger!", captions and its sound cues. */

/** Pops up: 0 hidden .. 1, overshooting, gone after `hold` s. */
function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The frog's "!", from the moment it spots the snake, up over the seam. */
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

/** An Indian bullfrog scores 12 in the game and grows the snake by 28 (logic/chapters/junglePrey.ts). */
export const SCORE_TEXT = '+12';
export const scoreAt = (t: number): FloatText | null => float(t - GULP_AT - 0.05, 1.1);
export const biggerAt = (t: number): FloatText | null => float(t - SPURT, 0.9);

/** "croak!" at each heave's croak, getting bigger; a muffled "croak?" from inside after the gulp. */
export const CROAK_TEXT = 'croak!';
export const MUFFLED_TEXT = 'croak?';
export function croakTextAt(t: number): (FloatText & { readonly size: number }) | null {
  for (const [i, c] of CROAKS.slice(1).entries()) {
    const f = float(t - c - 0.08, 0.75);
    if (f) return { ...f, size: 92 + 14 * i };
  }
  return null;
}
export const muffledAt = (t: number): FloatText | null => float(t - CROAK_IN_AT - 0.04, 1.1);

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

export const CAPTIONS: readonly Caption[] = [
  { text: 'that’s a whole bullfrog', y: 382, size: 104, from: 0.2, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 7.9 },
  { text: 'he called for backup', y: 382, size: 108, from: 8.6, to: 11.2 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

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

/**
 * A bullfrog's croak from the game's own effects: a low double plop (the
 * game's frog hop, dropped an octave) over the tomcat's growl pitched up into
 * a short rattling "rrrup".
 */
const croak = (t: number, pitch: number, gain: number, pan = -0.15): SoundCue[] => [
  { id: 'growl', t, pitch: 2.1 * pitch, gain: 0.75 * gain, pan },
  { id: 'plop', t: t + 0.02, pitch: 0.42 * pitch, gain, pan },
  { id: 'plop', t: t + 0.16, pitch: 0.5 * pitch, gain: 0.85 * gain, pan },
];

export const SOUNDS: readonly SoundCue[] = [
  { id: 'bump', t: BITE_AT, pitch: 0.6, gain: 0.95, pan: 0 },
  { id: 'plop', t: 1.2, pitch: 0.8, gain: 0.4, pan: -0.2 },
  ...HEAVES.flatMap((h, i): SoundCue[] => [
    ...croak(CROAKS[i + 1]! + 0.08, 1 - 0.06 * i, 1 + 0.1 * i),
    { id: 'squeeze', t: h, pitch: 0.75, gain: 0.8, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.55, gain: 0.75, pan: 0 },
  ]),
  ...KICKS.flatMap((k): SoundCue[] => [
    { id: 'plop', t: k, pitch: 1.2, gain: 0.5, pan: -0.15 },
    { id: 'squeak', t: k + 0.04, pitch: 0.6, gain: 0.35, pan: -0.15 },
  ]),
  // The legs slurped in like spaghetti.
  { id: 'gulp', t: SLURP_AT, pitch: 0.95, gain: 0.7, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.14, pitch: 1.15, gain: 0.6, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.8, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.5, gain: 0.8, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  // The muffled croak from inside: lower, softer, twice.
  ...croak(CROAK_IN_AT, 0.72, 0.55, 0),
  ...croak(CROAK_IN_AT + 0.24, 0.66, 0.45, 0),
  { id: 'steps', t: 7.5, pitch: 0.9, gain: 0.45, pan: 0.1 },
  ...HOP_TIMES.flatMap((h, i): SoundCue[] => [
    { id: 'plop', t: h.up, pitch: 0.9, gain: 0.4, pan: -0.5 + 0.2 * i },
    { id: 'bump', t: h.down, pitch: 1.1, gain: 0.4, pan: -0.4 + 0.2 * i },
  ]),
  ...croak(NEXT_CROAKS[0] + 0.08, 1.05, 0.8, -0.25),
  ...croak(NEXT_CROAKS[1] + 0.08, 1.05, 0.8, -0.25),
  { id: 'appear', t: SPOT_AT, pitch: 1.3, gain: 0.6, pan: -0.2 },
  ...croak(NEXT_CROAKS[2] + 0.06, 1.1, 0.75, -0.2),
  { id: 'strike', t: STRIKE_AT, pitch: 1, gain: 1, pan: 0 },
];
