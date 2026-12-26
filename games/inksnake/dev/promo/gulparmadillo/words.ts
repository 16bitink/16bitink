import { ramp } from '../short';
import { ALARM_AT, BOING_AT, CLONKS, LOOP_S, THUD_AT } from './story';

/** What's written on screen: the captions, the "clonk"s, the "!" and the "BOING". */
export interface Caption {
  readonly lines: readonly string[];
  /** The first line's baseline, and the type size (shrunk to fit the width). */
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
  /** 0 where it simply stands on the seam. */
  readonly fadeIn: number;
  readonly fadeOut: number;
}

export const QUESTION = 'fits or not?';
export const FACT: readonly string[] = ['a startled armadillo', 'can jump 3–4 ft', '(about 1 m) straight up'];
export const PUNCH = 'delivery.';
/** Beside the ruler, at the top of the jump. */
export const RULER_LABEL = ['3–4 ft', 'about 1 m'] as const;

export const CAPTIONS: readonly Caption[] = [
  { lines: [QUESTION], y: 440, size: 210, from: -1, to: 1.45, fadeIn: 0, fadeOut: 0.15 },
  { lines: [PUNCH], y: 450, size: 210, from: THUD_AT + 0.08, to: 7.95, fadeIn: 0.1, fadeOut: 0.12 },
  { lines: FACT, y: 378, size: 124, from: 8.05, to: 10.72, fadeIn: 0.15, fadeOut: 0.12 },
  { lines: [QUESTION], y: 440, size: 210, from: 12.8, to: LOOP_S + 1, fadeIn: 0.2, fadeOut: 0 },
];

export function captionAlpha(c: Caption, t: number): number {
  const fin = c.fadeIn > 0 ? ramp(t, c.from, c.from + c.fadeIn) : t >= c.from ? 1 : 0;
  const fout = c.fadeOut > 0 ? 1 - ramp(t, c.to - c.fadeOut, c.to) : t <= c.to ? 1 : 0;
  return Math.min(fin, fout);
}

/** In once the camera is back down: it stands on the bare earth between the snake and its tail. */
export const CREDIT = { text: 'InkSnake · 16bit.ink', from: THUD_AT + 0.1 } as const;

/** A word that pops up and is gone: its scale and its fade. */
export interface Pop {
  readonly scale: number;
  readonly alpha: number;
}
export function pop(since: number, hold: number): Pop | null {
  if (since < 0 || since > hold) return null;
  const scale = since < 0.08 ? (since / 0.08) * 1.25 : 1 + 0.25 * Math.max(0, 1 - (since - 0.08) / 0.08);
  return { scale, alpha: 1 - ramp(since, hold - 0.12, hold) };
}
export const alarmAt = (t: number): Pop | null => pop(t - ALARM_AT, 0.32);
export const boingAt = (t: number): Pop | null => pop(t - BOING_AT - 0.04, 0.92);

/** Three "clonk"s are written, one for every three struck. */
export const CLONK_WORDS = CLONKS.filter((_, k) => k % 3 === 0);
export const clonkAt = (t: number): readonly (Pop | null)[] => CLONK_WORDS.map((c) => pop(t - c, 0.5));
