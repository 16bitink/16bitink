import type { SfxId } from '../../../src/audio/recipes';
import {
  ATTACKED_AT, DRIVE_AT, DROWNED_AT, EELS_AT, EELS_POOL_AT, EXPLORER_AT, FILMED_AT, FISHERMEN_AT, FLEE_AT, HORSES_AT, IN_AT, LEAPING_AT, LOOP_S, MULES_AT, POOL_AT, SCIENTIST_AT, SHOCK_AT, SHOCKS, SO_AT,
  TALL_AT, THE_EELS_AT, TWO_AT, WAS_AT, WATER_AT, YEARS_AT, said, wrap,
} from './story';
import { WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, inside the area the apps' buttons leave clear (y 270 to 1250). The captions sit in the sky, over the horse's back. */
export const TEXT = {
  caption: { y: 362, size: 108 },
  caption2: { y: 470, size: 108 },
} as const;

/** The credit, small, under everything, in every frame. */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

export interface Line {
  readonly words: readonly Word[];
  /** The words by row, top to bottom: one or two. */
  readonly rows: readonly (readonly Word[])[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The voiceover's phrases, as how many words are in each row: two to five words a phrase, never a word left alone. */
const PHRASES: readonly (readonly number[])[] = [
  [4], [3], [3], // Thirty horses and mules… / versus a pool / of electric EELS.
  [2], [2], [3], [2], [3], [4], // In 1800, / the explorer / Alexander von Humboldt / watched fishermen / drive them into / the eels' muddy pool.
  [4], [2], [4], // The eels didn't flee… / they ATTACKED, / shocking again and again!
  [3], // Two horses drowned.
  [4], [3], [3], // For two hundred years, / it sounded like / a tall tale.
  [3], [3], [3], [4], // Then a scientist / filmed the eels / LEAPING out of / the water to shock!
  [2], [3], // So yes, / it really was
];

export const LINES: readonly Line[] = (() => {
  let next = 0;
  const groups = PHRASES.map((rows) => rows.map((n) => WORDS.slice(next, (next += n))));
  // The first line is up from frame 1 (its first word starts 0.04 s in), so the hook reads with the sound off.
  return groups.map((rows, i) => ({ words: rows.flat(), rows, from: i ? rows[0]![0]!.start : 0, to: i + 1 < groups.length ? groups[i + 1]![0]![0]!.start : LOOP_S }));
})();

/** The line on screen at time t, and the word being spoken in it. Nothing before the first word. */
export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.find((l) => u >= l.from && u < l.to);
  if (!line) return null;
  let word = -1;
  line.words.forEach((w, i) => {
    if (u >= w.start) word = i;
  });
  return { line, word: Math.max(0, word) };
}

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood a sentence: crackles and a boom for the
 * standoff (dramatic), hushed rustles and splashing hooves for the drive
 * (nervous), a held breath then a zap a word for the attack (surprised),
 * near silence and one low drop for the drowned (sad), page rustles and a
 * stamp's clang for the tall tale (sarcastic), a camera click, a leap and a
 * zap (excited), and the crackle coming back for the seam.
 */
export const SOUNDS: readonly SoundCue[] = [
  // The hook: the eel buzzing on the horse's leg.
  cue('zap', 0.02, 0.8, 0.07, 0.2),
  cue('splash', HORSES_AT, 0.7, 0.06, -0.3),
  cue('zap', MULES_AT + 0.3, 1.0, 0.06, 0.2),
  cue('lash', POOL_AT, 0.8, 0.05, -0.2),
  cue('zap', EELS_AT, 1.3, 0.12),
  cue('boom', EELS_AT + 0.02, 1.4, 0.06),
  // 1800: hushed, footsteps in the grass, reeds swishing, hooves in the water.
  cue('rustle', IN_AT, 0.5, 0.05),
  cue('rustle', EXPLORER_AT, 0.8, 0.06, -0.4),
  cue('click', said('Humboldt') + 0.2, 0.7, 0.04, -0.4),
  cue('rustle', FISHERMEN_AT, 1.3, 0.06, 0.3),
  cue('lash', FISHERMEN_AT + 0.25, 0.7, 0.05, 0.3),
  cue('splash', DRIVE_AT + 0.1, 0.8, 0.08, 0.4),
  cue('splash', DRIVE_AT + 0.45, 0.95, 0.07, 0.2),
  cue('splash', EELS_POOL_AT, 0.7, 0.08),
  cue('spotted', EELS_POOL_AT + 0.2, 0.6, 0.04),
  // The attack: the standoff, then a zap a word.
  cue('spotted', THE_EELS_AT, 0.8, 0.05),
  cue('rustle', FLEE_AT, 0.4, 0.04),
  cue('lunge', ATTACKED_AT - 0.04, 1.0, 0.12),
  cue('zap', ATTACKED_AT + 0.1, 1.2, 0.14),
  cue('splash', ATTACKED_AT + 0.15, 1.1, 0.1, -0.3),
  ...SHOCKS.map((at, i) => cue('zap', at, 1.1 + 0.15 * i, 0.12, i % 2 ? 0.3 : -0.3)),
  cue('squawk', SHOCKS[1] + 0.1, 0.5, 0.05, 0.4),
  cue('boom', SHOCKS[2] + 0.04, 1.2, 0.07),
  // Drowned: the hush, one low drop.
  cue('drop', DROWNED_AT, 0.45, 0.06),
  cue('rustle', TWO_AT, 0.3, 0.03),
  // The tall tale: pages, then the stamp.
  cue('rustle', YEARS_AT - 0.5, 1.6, 0.07, 0.2),
  cue('rustle', YEARS_AT - 0.1, 1.8, 0.06, -0.2),
  cue('clang', TALL_AT, 0.9, 0.1),
  cue('lose', TALL_AT + 0.25, 1.4, 0.04),
  // The lab: the camera, the leap, the shock.
  cue('click', FILMED_AT, 1.4, 0.07, 0.4),
  cue('powerup', SCIENTIST_AT, 1.2, 0.05),
  cue('lunge', LEAPING_AT - 0.05, 1.3, 0.11),
  cue('splash', LEAPING_AT + 0.05, 1.3, 0.12),
  cue('zap', WATER_AT, 1.1, 0.06),
  cue('zap', SHOCK_AT, 1.5, 0.15),
  cue('boom', SHOCK_AT + 0.02, 1.6, 0.06),
  // So yes: the crackle comes back.
  cue('zap', SO_AT, 0.9, 0.06, 0.2),
  cue('splash', WAS_AT, 0.8, 0.05),
];
