import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, CRAWL_FROM, GULP_AT, HEAVES, KICK_AT, LOOP_S, NEXT_AT, REAR_AT, seam, SLURP_AT, SLURP_FROM, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "Bigger!", captions, the fact line and the sound cues. No score: the coyote is a hunter in the game, not a meal. */

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The coyote's "!", from the moment it stops and sees the snake, up over the seam. */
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

export interface Caption {
  /** A "\n" breaks a line. */
  readonly text: string;
  /** Baseline of the first line. */
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}
export const CAPTION_FADE = 0.14;
export const LINE_GAP = 1.0;

/**
 * Frame 1's question: up at full strength on frame 1 and on the last frame
 * (it fades in through the strike), down before the first heave.
 */
export const FITS_OR_NOT: Caption = { text: 'fits or not?', y: 380, size: 132, from: -0.45, to: 1.75 };

/** The fact, checked (see the report): Hody & Kays 2018 (ZooKeys 759) on the spread; Chicago's Urban Coyote Research Project; NYC's Gotham Coyote Project. */
export const FACT_TEXT = 'coyotes now live in every\nUS state except Hawaii,\neven in Chicago\nand New York City';
export const FACT: Caption = { text: FACT_TEXT, y: 345, size: 88, from: 11.5, to: 16.7 };

export const CAPTIONS: readonly Caption[] = [
  FITS_OR_NOT,
  { text: 'he came to hunt\nthe snake', y: 390, size: 108, from: 2.0, to: 4.55 },
  { text: 'he’s taking it\nweirdly well', y: 390, size: 108, from: 4.7, to: 7.35 },
  { text: 'how did THAT fit', y: 420, size: 132, from: GULP_AT + 0.15, to: 11.2 },
  FACT,
];

/** How strongly a caption shows at t: frame 1's question by seam time, so it is up on both sides of the loop point. */
export const captionAlpha = (c: Caption, t: number): number => window01(c === FITS_OR_NOT ? seam(t) : t, c.from, c.to, c.from < 0 ? 0.2 : CAPTION_FADE);

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** A trot's footfalls: soft pads on gravel. */
const trot = (from: number, to: number): SoundCue[] => {
  const out: SoundCue[] = [];
  for (let t = from, i = 0; t < to; t += 1 / 4.4, i++) out.push({ id: 'steps', t, pitch: 1.7 + 0.15 * (i % 2), gain: 0.22, pan: -0.35 + 0.02 * i });
  return out;
};

export const SOUNDS: readonly SoundCue[] = [
  { id: 'bump', t: BITE_AT, pitch: 0.6, gain: 0.95, pan: 0 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'squeeze', t: h - 0.05, pitch: 0.75, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.1, pitch: 0.55, gain: 0.85, pan: 0 },
  ]),
  { id: 'gulp', t: KICK_AT, pitch: 0.7, gain: 0.6, pan: 0 },
  { id: 'nip', t: SLURP_FROM, pitch: 0.7, gain: 0.45, pan: -0.2 },
  { id: 'gulp', t: SLURP_AT, pitch: 0.9, gain: 0.85, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.16, pitch: 1.1, gain: 0.6, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.7, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.45, gain: 0.85, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  { id: 'steps', t: CRAWL_FROM + 0.4, pitch: 0.7, gain: 0.45, pan: 0.1 },
  { id: 'steps', t: 13.4, pitch: 0.65, gain: 0.35, pan: 0.15 },
  { id: 'card', t: 11.5, pitch: 0.9, gain: 0.45, pan: 0 },
  ...trot(NEXT_AT + 0.3, 18.8),
  { id: 'strike', t: REAR_AT + 0.05, pitch: 0.55, gain: 0.32, pan: 0.2 },
  { id: 'appear', t: SPOT_AT, pitch: 1.2, gain: 0.6, pan: -0.2 },
  { id: 'strike', t: STRIKE_AT, pitch: 0.9, gain: 1, pan: 0 },
];
