import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, wrap } from './story';
import { WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  credit: { y: 322, size: 42 },
  place: { y: 600, size: 104 },
  ask: { y: 700, size: 220 },
  caption: { y: 1118, size: 100 },
  caption2: { y: 1226, size: 100 },
} as const;

export interface Line {
  readonly words: readonly Word[];
  /** The words by row, top to bottom: one or two. */
  readonly rows: readonly (readonly Word[])[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The voiceover's phrases, as how many words are in each row: two to six words a phrase, never a word alone. */
const PHRASES: readonly (readonly number[])[] = [
  [3], [3], // This seagull swallowed / a whole RABBIT!
  [3, 2], // On Skomer Island, + in Wales,
  [3], [3], // the biggest gull / in the world
  [3], [4], // grabbed a rabbit… / tipped its head back…
  [4, 1], // and down it went, + HEADFIRST!
  [1, 4], // Weird? + Not for this gull.
  [3], [3], // Great black-backed gulls / hunt rabbits there.
  [4], [5], // So the next time / a gull stares at you…
  [3], [4, 1], // just be glad / you're not a rabbit, + because
];

export const LINES: readonly Line[] = (() => {
  let next = 0;
  const groups = PHRASES.map((rows) => rows.map((n) => WORDS.slice(next, (next += n))));
  return groups.map((rows, i) => ({
    words: rows.flat(),
    rows,
    from: i === 0 ? 0 : rows[0]![0]!.start,
    to: i + 1 < groups.length ? groups[i + 1]![0]![0]!.start : LOOP_S,
  }));
})();

/** The line on screen at time t, and the word being spoken in it (-1: none yet). */
export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.find((l) => u >= l.from && u < l.to);
  if (!line) return null;
  let word = -1;
  line.words.forEach((w, i) => {
    if (u >= w.start) word = i;
  });
  return { line, word };
}

/** The key word of each phrase, coloured even before it is said. */
export const KEY_WORDS: ReadonlySet<string> = new Set(['RABBIT!', 'Skomer', 'biggest', 'grabbed', 'tipped', 'HEADFIRST!', 'Weird?', 'black-backed', 'rabbits', 'stares', 'glad', 'rabbit,']);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood a beat: gulps and a bright sting for the
 * hook; surf and far gull calls at the island; a proud sting on "biggest";
 * the lunge, a rustle in the grass and a whoosh for the grab and the toss;
 * three gulps and a crash on "HEADFIRST!"; two boops and a sly sting for the
 * smug gull; rustles and calls in the colony; a low drop and slow heartbeat
 * thumps for the stare; a cheeky click and the gulps back into frame 1.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1: gulps, a bright sting on "RABBIT!".
  cue('suck', 0.05, 0.75, 0.1, 0.1),
  cue('suck', 0.98, 0.7, 0.08, 0.1),
  cue('clang', AT.rabbit, 1.5, 0.07),
  cue('powerup', AT.rabbit + 0.3, 1.7, 0.07),
  // Curious: surf, far gulls, a soft ding on the name.
  cue('splash', CUTS.island + 0.05, 0.6, 0.07, -0.3),
  cue('squawk', CUTS.island + 0.4, 2.2, 0.035, 0.5),
  cue('powerup', AT.skomer, 1.9, 0.06),
  cue('splash', AT.wales, 0.55, 0.06, 0.3),
  cue('squawk', AT.wales + 0.2, 2.4, 0.03, -0.5),
  // Proud: a big call and a sting on "biggest".
  cue('squawk', AT.biggest, 1.5, 0.08, 0.1),
  cue('grow', AT.biggest + 0.1, 1.1, 0.07),
  // Sudden: the lunge, the grass, the lift.
  cue('lunge', AT.grabbed - 0.04, 0.9, 0.1, 0.2),
  cue('rustle', AT.grabbed + 0.18, 1.0, 0.1, 0.2),
  cue('dash', AT.rabbit2 - 0.05, 1.2, 0.07),
  // Drama: the toss, three gulps, the crash on "HEADFIRST!".
  cue('dash', AT.tipped + 0.1, 0.9, 0.08, -0.1),
  cue('suck', AT.back, 0.8, 0.09),
  cue('suck', AT.down - 0.05, 0.75, 0.1),
  cue('suck', AT.went - 0.05, 0.7, 0.1),
  cue('eatBig', AT.headfirst - 0.02, 0.8, 0.1),
  cue('smash', AT.headfirst + 0.02, 1.2, 0.09),
  // Chuckle: two boops on "Weird?", a sly sting on "Not".
  cue('click', AT.weird, 1.7, 0.09, -0.2),
  cue('click', AT.weird + 0.16, 1.35, 0.09, 0.2),
  cue('spotted', AT.not, 1.3, 0.07, 0.1),
  // Sly: the colony's grass and calls.
  cue('rustle', CUTS.rabbits + 0.2, 1.3, 0.06, -0.3),
  cue('squawk', AT.gulls, 1.9, 0.05, 0.4),
  cue('rustle', AT.rabbits, 1.4, 0.06, 0.3),
  cue('spotted', AT.hunt, 1.1, 0.07, -0.2),
  // Nervous: a low drop and slow thumps.
  cue('drop', CUTS.stare + 0.05, 0.45, 0.09),
  cue('boom', AT.gull3, 0.5, 0.06),
  cue('boom', AT.stares + 0.1, 0.5, 0.06),
  cue('boom', AT.you, 0.48, 0.07),
  // Sarcastic: a cheeky click, then the gulps that run into frame 1.
  cue('click', AT.just, 1.5, 0.08),
  cue('suck', AT.rabbit3, 0.75, 0.09, 0.1),
  cue('suck', AT.because + 0.1, 0.72, 0.08, 0.1),
];
