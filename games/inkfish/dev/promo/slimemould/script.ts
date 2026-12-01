import type { SfxId } from '../../../src/audio/recipes';
import { AT, CROSS_S, DROP_ORDER, GLINT, ICONS, landAt, LOOP_S, MACRO_BRAIN, sceneFrom, TWEEZERS, wrap } from './story';
import { WORDS, type Word } from './words';

/** What's written over the picture (the hook, the spoken phrases) and the sound effects under the voice. */

/** Every text's baseline and size, all inside the band the apps' buttons leave clear (y 270 to 1250), above the network. */
export const TEXT = {
  hook1: { y: 366, size: 112 },
  hook2: { y: 486, size: 122 },
  caption: { y: 400, size: 108 },
  /** A phrase on two rows. */
  row1: { y: 360, size: 102 },
  row2: { y: 468, size: 102 },
} as const;

/** The hook: the first sentence, on two lines at the top, over frame 1. */
export const HOOK_WORDS: readonly Word[] = WORDS.slice(0, 6);
export const HOOK_ROWS: readonly (readonly Word[])[] = [HOOK_WORDS.slice(0, 3), HOOK_WORDS.slice(3)];

export interface Line {
  /** One or two rows of words. */
  readonly rows: readonly (readonly Word[])[];
  readonly words: readonly Word[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The voiceover after the hook as whole phrases: the words in each row. */
const PHRASES: readonly (readonly number[])[] = [
  [4], // It's a slime mould.
  [3], // One giant cell.
  [2], // No brain.
  [4], // Scientists put oat flakes
  [3, 3], // where 36 towns / around Tokyo are…
  [5], // and in about a DAY,
  [3, 3], // it grew tubes / linking them all!
  [4], // Its network came out
  [3, 4], // about as efficient / as the REAL railway.
  [2], // No brain.
  [2], // No plan.
  [2], // No coffee.
  [2], // And yet, (the loop's first words follow it)
];

export const LINES: readonly Line[] = (() => {
  const said = WORDS.slice(HOOK_WORDS.length);
  let i = 0;
  const rowsOf = PHRASES.map((counts) => counts.map((n) => said.slice(i, (i += n))));
  // "And yet," never stands alone: the loop's first words wait beside it, and the seam says them.
  const last = rowsOf[rowsOf.length - 1]!;
  rowsOf[rowsOf.length - 1] = [[...last[0]!, ...([['this', 0], ['blob…', 1]] as const).map(([text, k]) => {
    const w = HOOK_WORDS[k]!;
    return { text, start: w.start + LOOP_S, end: w.end + LOOP_S };
  })]];
  return rowsOf.map((rows, n) => ({ rows, words: rows.flat(), from: rows[0]![0]!.start, to: n + 1 < rowsOf.length ? rowsOf[n + 1]![0]![0]!.start : LOOP_S }));
})();

/** The hook is up from the loop's first frame until the first phrase. */
export const HOOK_TO = LINES[0]!.from;

function spoken(words: readonly Word[], u: number): number {
  let word = -1;
  words.forEach((w, i) => {
    if (u >= w.start) word = i;
  });
  return word;
}

/** The hook's word being spoken (0 .. 5, -1 before the first), or null once it's gone. */
export function hookAt(t: number): number | null {
  const u = wrap(t);
  return u < HOOK_TO ? spoken(HOOK_WORDS, u) : null;
}

/** The phrase on screen at time t, and the word being spoken in it. */
export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.find((l) => u >= l.from && u < l.to);
  return line ? { line, word: spoken(line.words, u) } : null;
}

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** A soft tick as each flake lands, a little higher as they go. */
const TICKS: readonly SoundCue[] = DROP_ORDER.slice(1).map((town, k) => cue('click', landAt(town), 1.1 + (k % 6) * 0.08, 0.13, ((k % 5) - 2) * 0.15));

/**
 * Quiet under the voice, one mood a beat: a wet swell and a bright chime for
 * the hook; a slow squelch and a soft rustle for the living front, a swish as
 * the brain is crossed out; the tweezers' click and a tick for every flake;
 * a long rising swell as the web spreads through the day, a chime when it
 * links them all; a whoosh for the train and a bright zap for the match; a
 * pop for each icon and a swish for each cross; a soft swell into the loop.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('suck', 0.05, 0.6, 0.12, -0.1),
  cue('powerup', AT.train, 1.2, 0.09),
  cue('suck', sceneFrom('macro') + 0.05, 0.45, 0.16),
  cue('rustle', AT.giant, 0.6, 0.14, 0.2),
  cue('drop', MACRO_BRAIN.in + 0.05, 1.4, 0.12),
  cue('lash', MACRO_BRAIN.cross, 1.3, 0.12),
  cue('lash', MACRO_BRAIN.cross + CROSS_S / 2, 1.5, 0.1),
  cue('click', TWEEZERS.set, 1.6, 0.26, 0.1),
  ...TICKS,
  cue('grow', AT.and + 0.1, 0.7, 0.14),
  cue('rustle', AT.grew, 0.7, 0.14, -0.2),
  cue('rustle', AT.linking, 0.8, 0.12, 0.2),
  cue('powerup', AT.all, 1.35, 0.1),
  cue('lunge', AT.network + 0.1, 0.8, 0.1, -0.3),
  cue('zap', GLINT.from, 1.4, 0.07),
  cue('win', AT.railway, 1.0, 0.06),
  ...ICONS.flatMap((b) => [cue('drop', b.in + 0.05, 1.3, 0.12), cue('lash', b.cross, 1.3, 0.12), cue('lash', b.cross + CROSS_S / 2, 1.5, 0.1)]),
  cue('suck', AT.and2 - 0.1, 0.55, 0.12),
];
