import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { FAN_AT, GULPS, seam, SLURP_AT, SNAP_AT, SNEEZE_AT, TICKLE_AT } from './story';

/** The short's captions, its two big sound words, and its sound cues. */
export interface Caption {
  readonly lines: readonly string[];
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

/** Fact-checked (coordinator, 2026-12-26). */
export const FACT_LINES = ['a peacock’s train:', 'about 5 ft (1.5 m),', 'over 60% of his length'] as const;
/** "fits or not?" starts before the loop point, so it's up on frame 1. */
export const FITS_OR_NOT: Caption = { lines: ['fits or not?'], y: 362, size: 120, from: -0.14, to: 1.12 };
export const CAPTIONS: readonly Caption[] = [
  FITS_OR_NOT,
  { lines: ['he votes NOT'], y: 392, size: 146, from: 2.15, to: 3.85 },
  { lines: ['the snake votes YES'], y: 382, size: 112, from: 4.75, to: 7.2 },
  { lines: ['it kept a souvenir'], y: 382, size: 118, from: 7.85, to: 9.35 },
  { lines: FACT_LINES, y: 360, size: 98, from: 9.45, to: 12.25 },
];
const FADE = 0.12;
export const captionAlpha = (c: Caption, t: number): number => window01(c.from < 0 ? seam(t) : t, c.from, c.to, FADE);

export interface Shout {
  readonly text: string;
  readonly at: number;
  readonly hold: number;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly turn: number;
}
export const SHOUTS: readonly Shout[] = [
  { text: 'FWOOMP!', at: FAN_AT + 0.06, hold: 0.95, x: 540, y: 415, size: 200, turn: -0.07 },
  { text: 'ACHOO!', at: SNEEZE_AT - 0.02, hold: 0.52, x: 540, y: 450, size: 220, turn: 0.06 },
];
export interface Pop { readonly scale: number; readonly alpha: number }
export function popAt(s: Shout, t: number): Pop | null {
  const u = t - s.at;
  if (u < 0 || u >= s.hold) return null;
  const grow = u < 0.1 ? 0.3 + (u / 0.1) * 0.85 : 1 + 0.15 * Math.max(0, 1 - (u - 0.1) / 0.1);
  return { scale: grow, alpha: 1 - ramp(u, s.hold - 0.15, s.hold) };
}

export interface SoundCue { readonly id: SfxId; readonly t: number; readonly pitch: number; readonly gain: number; readonly pan: number }
const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });
export const SOUNDS: readonly SoundCue[] = [
  cue('cluck', 0.12, 1.25, 0.55, -0.2), cue('cluck', 0.55, 1.1, 0.4, -0.2),
  // The fan: a rush of wings, a thump, the peacock's call, then the rattle of quills.
  cue('dive', FAN_AT - 0.04, 0.8, 0.8), cue('bump', FAN_AT + 0.12, 0.6, 1),
  ...[0, 0.05, 0.1, 0.15].map((s, i) => cue('flap', FAN_AT + s, 0.7 + i * 0.12, 0.8, i * 0.3 - 0.45)),
  cue('caw', FAN_AT + 0.3, 1.45, 0.7, -0.2),
  ...Array.from({ length: 12 }, (_, i) => cue('card', 1.95 + i * 0.12, 1.5 + (i % 3) * 0.12, 0.35, (i % 2) * 0.6 - 0.3)),
  cue('tick', 2.55, 1, 0.5, 0.3), cue('tick', 2.8, 0.85, 0.5, 0.3),
  cue('dive', 3.6, 0.5, 0.35),
  ...GULPS.flatMap((g, i) => [cue('squeeze', g + 0.02, 0.8 - i * 0.06, 0.8), cue('gulp', g + 0.24, 0.62 - i * 0.05, 0.85)]),
  ...Array.from({ length: 8 }, (_, i) => cue('flap', SLURP_AT + i * 0.085, 1.1 + i * 0.13, 0.4, -0.4 + i * 0.07)),
  cue('swallow', SNAP_AT - 0.04, 0.8, 0.95), cue('plop', SNAP_AT + 0.05, 1.1, 0.8),
  cue('grown', 8.02, 1.1, 0.5),
  ...[TICKLE_AT + 0.2, 11.98, 12.1].map((t, i) => cue('squeak', t, 1.1 + i * 0.15, 0.3, -0.2)),
  cue('appear', 12.2, 0.8, 0.6), cue('appear', 12.5, 1.05, 0.75),
  cue('strike', SNEEZE_AT - 0.02, 0.6, 1), cue('bump', SNEEZE_AT, 0.7, 1),
  ...[0.12, 0.22, 0.32].map((s, i) => cue('flap', SNEEZE_AT + s, 0.9 + i * 0.1, 0.7, -0.3)),
  cue('caw', 13.2, 1.5, 0.55, -0.2),
];
