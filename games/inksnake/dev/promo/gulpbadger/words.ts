import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BACK_OUT_AT, CLOSE_AT, CONTACT_AT, HEAVES, LOOP_S, POP_AT, GONE_AT, RETURN_AT, STAND_AT, STRIKE_AT, TROT_AT, wrap } from './story';

/** The short's captions, the python's "?", the sand the scrabbling throws, the screen shake and the sound cues. */

export interface Caption {
  readonly lines: readonly string[];
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

/** "fits or not?" is on screen at frame 1 and fades in before the seam (from −1.1 s), so the loop closes on it. */
export const CAPTIONS: readonly Caption[] = [
  { lines: ['fits or not?'], y: 382, size: 132, from: -1.1, to: 1.55 },
  { lines: ['that’s a LOT of badger'], y: 382, size: 100, from: 1.7, to: 2.95 },
  { lines: ['it’s going in…'], y: 382, size: 112, from: 3.0, to: 4.15 },
  { lines: ['the bulge is real'], y: 382, size: 112, from: 4.2, to: BACK_OUT_AT + 0.05 },
  { lines: ['wait, he’s backing OUT'], y: 382, size: 100, from: BACK_OUT_AT + 0.1, to: POP_AT - 0.1 },
  { lines: ['NOPE.'], y: 410, size: 150, from: POP_AT + 0.02, to: TROT_AT + 0.9 },
  { lines: ['unbothered'], y: 382, size: 120, from: TROT_AT + 0.95, to: 10.1 },
  { lines: ['Honey badgers hunt snakes —', 'even puff adders and cobras.'], y: 370, size: 92, from: 10.3, to: 15.2 },
];
const CAPTION_FADE = 0.12;

/** Caption alpha on the loop (a caption may start before the seam and run past it). */
export function captionAlpha(c: Caption, t: number): number {
  const u = wrap(t);
  return window01(c.from < 0 && u > LOOP_S / 2 ? u - LOOP_S : u, c.from, c.to, CAPTION_FADE);
}

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

export interface Popup {
  readonly rise: number;
  readonly alpha: number;
  readonly size: number;
}

/** The python's puzzled "?" after the badger walks off. */
export function puzzleAt(t: number): Popup | null {
  const s = wrap(t) - (POP_AT + 0.75);
  if (s < 0 || s > 3.6) return null;
  const grow = s < 0.18 ? (s / 0.18) * 1.25 : 1 + 0.25 * Math.max(0, 1 - (s - 0.18) / 0.12);
  return { rise: Math.min(1, s / 0.3), alpha: Math.min(1, s / 0.08) * (1 - ramp(s, 3.2, 3.6)), size: grow };
}

export interface Grain {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly alpha: number;
}

/** The scrabbling hind feet throw sand back: puffs that drift off right and fade. */
const PUFFS = [1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4.1, 4.4, 4.8, 5.5, 5.9, 6.3, 6.7] as const;
export function sandAt(t: number, rumpX: number, y: number): readonly Grain[] {
  const u = wrap(t);
  return PUFFS.flatMap((p, i) => {
    const s = u - p;
    if (s < 0 || s > 0.7) return [];
    const k = i * 2.399;
    return Array.from({ length: 3 }, (_, j) => ({
      x: rumpX + 30 + s * (110 + 30 * j) + 10 * Math.cos(k + j),
      y: y + (j - 1) * 46 + 16 * Math.sin(k * 3 + j) - 30 * s,
      r: 10 + 16 * s + 3 * j,
      alpha: 0.5 * (1 - ramp(s, 0.15, 0.7)),
    }));
  });
}

export function shakeAt(t: number): { x: number; y: number } {
  const u = wrap(t);
  const jolts = [{ at: CONTACT_AT, amp: 14 }, ...HEAVES.map((h) => ({ at: h, amp: 9 })), { at: POP_AT, amp: 18 }];
  return jolts.reduce((sum, j) => {
    const s = u - j.at;
    if (s < 0 || s > 0.3) return sum;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    return { x: sum.x + amp * Math.sin(s * 120), y: sum.y + amp * 0.7 * Math.cos(s * 150) };
  }, { x: 0, y: 0 });
}

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const steps = (from: number, to: number, every: number, gain: number, pan: number): SoundCue[] =>
  Array.from({ length: Math.floor((to - from) / every) }, (_, i) => ({ id: 'steps' as SfxId, t: from + i * every, pitch: 1.1, gain, pan }));

export const SOUNDS: readonly SoundCue[] = [
  { id: 'strike', t: STRIKE_AT + 0.2, pitch: 1, gain: 1, pan: -0.2 },
  { id: 'bump', t: CONTACT_AT, pitch: 0.7, gain: 0.95, pan: 0 },
  { id: 'growl', t: CONTACT_AT + 0.25, pitch: 1.1, gain: 0.85, pan: 0.2 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'squeeze', t: h - 0.05, pitch: 0.8, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.1, pitch: 0.65, gain: 0.85, pan: 0 },
  ]),
  { id: 'swallow', t: 4.05, pitch: 0.8, gain: 0.9, pan: 0 },
  { id: 'growl', t: 4.4, pitch: 0.8, gain: 0.9, pan: 0.2 },
  { id: 'bump', t: 4.7, pitch: 0.6, gain: 0.8, pan: 0 },
  { id: 'growl', t: 5.0, pitch: 0.9, gain: 0.8, pan: 0.2 },
  { id: 'bump', t: 5.3, pitch: 0.55, gain: 0.8, pan: 0 },
  ...[5.8, 6.4, 6.9].map((t): SoundCue => ({ id: 'squeeze', t, pitch: 1.1, gain: 0.7, pan: 0.1 })),
  ...steps(2.1, POP_AT, 0.28, 0.35, 0.3),
  { id: 'plop', t: POP_AT, pitch: 0.7, gain: 1, pan: 0 },
  { id: 'bump', t: POP_AT + 0.02, pitch: 0.5, gain: 0.8, pan: 0 },
  { id: 'growl', t: POP_AT + 0.45, pitch: 1.3, gain: 0.7, pan: 0.3 },
  { id: 'appear', t: POP_AT + 0.78, pitch: 0.9, gain: 0.6, pan: -0.2 },
  { id: 'squeak', t: POP_AT + 1.2, pitch: 0.8, gain: 0.5, pan: -0.3 },
  ...steps(TROT_AT, GONE_AT, 0.22, 0.4, 0.25),
  ...steps(RETURN_AT, STAND_AT, 0.22, 0.4, 0.25),
  { id: 'nip', t: CLOSE_AT + 0.05, pitch: 0.7, gain: 0.5, pan: -0.2 },
];
