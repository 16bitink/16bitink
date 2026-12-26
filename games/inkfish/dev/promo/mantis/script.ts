import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, wrap } from './story';
import { WORDS, type Word } from './words';

/** What's written over the picture and the sound effects under the voice. */

/** Texts on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 1205, size: 100 },
  inches: { y: 440, size: 150 },
  cm: { y: 620, size: 150 },
  upTo: { y: 344, size: 84 },
  speed: { y: 478, size: 124 },
  /** The burst that stands in for the caption on "BAM!": its middle and scale. */
  bam: { y: 1105, size: 180, scale: 0.72 },
  rude: { y: 440, size: 190 },
} as const;

/** On-picture labels, both unit systems. */
export const LABELS = { inches: '4 in', cm: '10 cm', upTo: 'up to', mph: '50 mph', kmh: '80 km/h', rude: 'RUDE!' } as const;

export interface Line {
  readonly words: readonly Word[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** How many words each caption line takes: broken where the narrator breathes, at most four words and 18 letters. */
const LINE_WORDS: readonly number[] = [2, 3, 3, 3, 1, 4, 2, 2, 3, 2, 3, 3, 3, 2, 1, 1, 1, 1, 2, 1, 2, 3, 1, 3, 4, 1];

export const LINES: readonly Line[] = (() => {
  const starts = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));
  const total = LINE_WORDS.reduce((s, n) => s + n, 0);
  if (total !== WORDS.length) throw new Error(`the caption lines take ${total} words, the voiceover has ${WORDS.length}`);
  return LINE_WORDS.map((n, i) => ({
    words: WORDS.slice(starts[i]!, starts[i]! + n),
    from: i === 0 ? 0 : WORDS[starts[i]!]!.start,
    to: i + 1 < LINE_WORDS.length ? WORDS[starts[i + 1]!]!.start : LOOP_S,
  }));
})();

/** The line on screen at time t. */
export function captionAt(t: number): Line | null {
  const u = wrap(t);
  return LINES.find((l) => u >= l.from && u < l.to) ?? null;
}

/** Words in the key colour whenever they are on screen. */
export const KEY_WORDS: ReadonlySet<string> = new Set([
  'shrimp', 'HOLE', 'Tyson.', 'mantis', 'shrimp,', 'four', 'inches', 'ten', 'centimeters.', 'fast,', 'BOILS', 'bubbles!', 'Smashed.', 'Cracked.', '1998…', 'glass.', 'BAM!', 'tougher',
]);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });
const cut = (i: number): number => CUTS[i]!.at;

/**
 * Quiet under the voice, a new set every beat: glass and water for the hook,
 * a ring bell and jabs for his name, ruler ticks, a slow swell into a fizz of
 * bubbles, two cracks (and a huffy crab), a seaside hush, BAM, and the steel
 * tank thudding down before he winds up.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('smash', 0.01, 1.3, 0.2),
  cue('boom', 0.01, 1.1, 0.14),
  ...[0.12, 0.3, 0.55, 0.9].map((t, i) => cue('click', t, 2 + 0.2 * i, 0.07, i % 2 ? 0.4 : -0.4)),
  ...[0.1, 0.8, 1.6, 2.3].map((t, i) => cue('splash', t, 0.8 + 0.1 * (i % 2), 0.09, i % 2 ? 0.3 : -0.3)),
  cue('clang', cut(1) + 0.03, 1.7, 0.08),
  cue('dash', 3.2, 1.5, 0.06, 0.2),
  cue('dash', 3.42, 1.6, 0.05, -0.2),
  cue('smash', AT.tyson + 0.08, 1.6, 0.07),
  cue('clang', AT.course + 0.02, 1.9, 0.08),
  cue('clang', AT.course + 0.26, 1.9, 0.07),
  cue('rustle', cut(2) + 0.05, 0.8, 0.06),
  ...[0, 1, 2, 3].map((i) => cue('click', AT.four + 0.1 * i, 1.3 + 0.12 * i, 0.08, -0.4 + 0.25 * i)),
  cue('powerup', AT.ten + 0.1, 1.5, 0.05),
  cue('suck', AT.kind, 0.5, 0.09),
  cue('dash', AT.fast - 0.05, 0.45, 0.13, -0.2),
  cue('zap', AT.boils + 0.02, 0.8, 0.09, 0.2),
  cue('boom', AT.boils + 0.02, 0.8, 0.12),
  ...Array.from({ length: 10 }, (_, i) => cue('drop', AT.boils + 0.12 + i * 0.09, 1.1 + 0.13 * (i % 4), 0.06, i % 2 ? 0.35 : -0.1)),
  cue('rustle', AT.snails, 1.2, 0.05, 0.3),
  cue('smash', AT.smashed + 0.05, 1.1, 0.17, 0.2),
  cue('click', AT.smashed + 0.3, 0.8, 0.08, 0.4),
  cue('yuck', AT.smashed + 0.42, 1.6, 0.05, 0.3),
  cue('click', AT.crabs + 0.05, 1.5, 0.08, 0.3),
  cue('click', AT.crabs + 0.2, 1.7, 0.08, 0.3),
  cue('smash', AT.cracked + 0.05, 1.35, 0.17, 0.2),
  ...[0.3, 0.4, 0.5, 0.6].map((d, i) => cue('click', AT.cracked + d, 1.4 + 0.1 * (i % 2), 0.07, 0.2 + 0.15 * i)),
  cue('squawk', AT.england - 0.25, 1.1, 0.05, 0.5),
  cue('splash', AT.england, 0.6, 0.05, -0.3),
  cue('click', AT.year, 0.9, 0.09),
  cue('spotted', AT.looked, 0.8, 0.05),
  cue('suck', AT.glass + 0.12, 0.7, 0.08),
  cue('smash', AT.bam, 0.9, 0.26),
  cue('boom', AT.bam, 0.9, 0.2),
  cue('splash', AT.bam + 0.12, 0.7, 0.12),
  cue('clang', AT.they + 0.28, 0.5, 0.1),
  cue('click', AT.tank, 0.7, 0.08),
  cue('grow', AT.because - 0.05, 0.7, 0.06),
  cue('suck', AT.because + 0.05, 0.9, 0.08),
  cue('dash', LOOP_S - 0.15, 0.9, 0.1),
];
