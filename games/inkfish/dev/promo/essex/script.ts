import type { SfxId } from '../../../src/audio/recipes';
import {
  AGAIN_AT, AND_AGAIN_AT, AROUND_AT, BOATS_AT, CREW_AT, DOWN_AT, ESSEX_AT, EVER_AT, FAMOUS_AT, HERMAN_AT, HUGE_AT, IMPACTS, LOOP_S, MATE_AT, MOBY_AT, MONTHS_AT, PACIFIC_AT,
  REAL_MOBY_AT, SO_AT, THIRTY_AT, TURNED_AT, TURNED_INTO_AT, WAS_AT, WENT_AT, WROTE_AT, wrap, YEAR_AT,
} from './story';
import { WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, inside the area the apps' buttons leave clear (y 270 to 1250). The captions sit in the sky. */
export const TEXT = {
  caption: { y: 352, size: 104 },
  caption2: { y: 458, size: 104 },
  date: { y: 1196, size: 64 },
  year: { y: 620, size: 150 },
  yearNote: { y: 700, size: 58 },
  bookYear: { y: 1236, size: 70 },
} as const;

export interface Line {
  readonly words: readonly Word[];
  /** The words by row, top to bottom: one or two. */
  readonly rows: readonly (readonly Word[])[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The voiceover's phrases, as how many words are in each row: two to six words a phrase, never a word left alone. */
const PHRASES: readonly (readonly number[])[] = [
  [3, 3], [4], // A WHALE that / sank a ship… // and gave us Moby-Dick!
  [3], // 1820, the Pacific.
  [4], [2, 2], // A huge sperm whale / rammed the / whaleship Essex…
  [2], [4], // turned around… / and rammed it AGAIN!
  [4], [4], [5], // The ship went down, / and the crew drifted / for months in tiny boats.
  [3], [4], // The first mate / wrote it all down…
  [4], [2], // and thirty years later, / Herman Melville
  [3], [3], [3], // turned it into / the most famous / whale story EVER!
  [2], [4], // So yes, / the real Moby-Dick was
];

export const LINES: readonly Line[] = (() => {
  let next = 0;
  const groups = PHRASES.map((rows) => rows.map((n) => WORDS.slice(next, (next += n))));
  if (next !== WORDS.length) throw new Error(`phrases cover ${next} of ${WORDS.length} words`);
  // The first line is up from frame 1, so the hook reads with the sound off.
  return groups.map((rows, i) => ({ words: rows.flat(), rows, from: i ? rows[0]![0]!.start : 0, to: i + 1 < groups.length ? groups[i + 1]![0]![0]!.start : LOOP_S }));
})();

/** The line on screen at time t, and the word being spoken in it. */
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

/** A cue at loop time t (wrapped, so a hit just before the seam rings on at the start). */
const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t: wrap(t), pitch, gain, pan });

/** A hit on the hull: the crack of planks, a low boom, the sea thrown up. */
const hit = (at: number, power: number): SoundCue[] => [
  cue('smash', at, 0.7, 0.13 * power),
  cue('boom', at + 0.01, 0.8, 0.09 * power),
  cue('clang', at + 0.03, 0.45, 0.05 * power, 0.2),
  cue('splash', at + 0.08, 0.7, 0.1 * power, -0.2),
  cue('splash', at + 0.4, 0.9, 0.05 * power, 0.3),
];

/**
 * Quiet under the voice, one set a mood: the hits (epic), a low wind and a
 * far spout (tense), a lash of flukes and a rushing lunge (shock), one low
 * drop and the hush (sad), a quill and pages (curious), a rising cheer and a
 * chime at "EVER" (triumphant), a cheeky whoosh as the whale cruises in.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1's hit rings on over the loop point; the book pops at "Moby-Dick".
  ...hit(IMPACTS[0], 1),
  cue('powerup', MOBY_AT, 1.1, 0.05, 0.3),
  // 1820, the Pacific: wind, a spout far off.
  cue('rustle', YEAR_AT, 0.35, 0.06),
  cue('rustle', YEAR_AT + 0.7, 0.3, 0.05, -0.3),
  cue('spotted', PACIFIC_AT, 0.55, 0.05, -0.4),
  cue('splash', PACIFIC_AT + 0.1, 0.5, 0.04, -0.4),
  // The charge and the first hit.
  cue('dash', HUGE_AT + 0.2, 0.6, 0.07, -0.4),
  cue('lunge', IMPACTS[1] - 0.25, 0.7, 0.08, -0.2),
  ...hit(IMPACTS[1], 1),
  cue('spotted', ESSEX_AT, 0.7, 0.04),
  // Turned around: flukes up and the wake looping.
  cue('lash', TURNED_AT + 0.1, 0.6, 0.08, -0.3),
  cue('splash', TURNED_AT + 0.25, 0.6, 0.07, -0.3),
  cue('dash', AROUND_AT, 0.5, 0.06, 0.3),
  // Straight at us, then the second hit, bigger.
  cue('lunge', AND_AGAIN_AT, 0.55, 0.1),
  cue('dash', AND_AGAIN_AT + 0.15, 0.8, 0.07),
  ...hit(IMPACTS[2], 1.5),
  // The ship goes down: one low drop, then the hush.
  cue('drop', WENT_AT + 0.1, 0.4, 0.07),
  cue('splash', DOWN_AT, 0.45, 0.05),
  cue('lose', DOWN_AT + 0.3, 0.7, 0.03),
  // The drift: barely anything, a soft swell.
  cue('rustle', CREW_AT, 0.25, 0.04),
  cue('drop', MONTHS_AT, 0.3, 0.03),
  cue('rustle', BOATS_AT + 0.3, 0.3, 0.035, 0.3),
  // The first mate: a quill scratching, a page.
  cue('rustle', MATE_AT + 0.2, 1.8, 0.04, 0.2),
  cue('rustle', WROTE_AT, 2.2, 0.05, 0.2),
  cue('rustle', WROTE_AT + 0.45, 2.0, 0.04, 0.2),
  // Thirty years: pages riffling with the counter.
  cue('rustle', THIRTY_AT, 1.5, 0.06),
  cue('rustle', THIRTY_AT + 0.35, 1.7, 0.05, -0.2),
  cue('click', THIRTY_AT + 0.75, 1.3, 0.04),
  // Melville, the book, "EVER!".
  cue('powerup', HERMAN_AT, 0.9, 0.06),
  cue('win', TURNED_INTO_AT + 0.1, 1.0, 0.05),
  cue('clang', FAMOUS_AT, 1.6, 0.03, 0.3),
  cue('win', EVER_AT, 1.25, 0.07),
  cue('powerup', EVER_AT + 0.05, 1.5, 0.05, -0.2),
  // So yes: a cheeky whoosh as it cruises in.
  cue('dash', SO_AT + 0.2, 0.5, 0.06, -0.5),
  cue('powerup', REAL_MOBY_AT, 1.2, 0.04, 0.3),
  cue('lunge', WAS_AT + 0.1, 0.65, 0.08, -0.2),
];
