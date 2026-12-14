import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, wrap } from './story';
import { WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 430, size: 104 },
  place: { y: 1236, size: 58 },
  ask: { y: 640, size: 150 },
} as const;

export interface Line {
  readonly words: readonly Word[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The voiceover's phrases, as how many words are in each: two to six words a phrase, never a word alone. */
const PHRASES: readonly number[] = [
  2, 3, // An OCTOPUS… / catching a seagull!
  3, // In Victoria, Canada,
  6, 3, // a gull sat on the water / by the breakwater…
  5, 2, // when an arm came up / from below.
  4, // A giant Pacific octopus
  3, 4, // wrapped it up / and pulled it UNDER!
  2, 2, // Seagulls steal / everybody's lunch.
  2, 4, // This time, / the lunch fought back!
  4, // And nobody believed it…
  3, 3, // until they saw / the photos of
];

export const LINES: readonly Line[] = (() => {
  let next = 0;
  const groups = PHRASES.map((n) => WORDS.slice(next, (next += n)));
  return groups.map((words, i) => ({
    words,
    from: i === 0 ? 0 : words[0]!.start,
    to: i + 1 < groups.length ? groups[i + 1]![0]!.start : LOOP_S,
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
export const KEY_WORDS: ReadonlySet<string> = new Set([
  'OCTOPUS…', 'seagull!', 'Victoria,', 'gull', 'breakwater…', 'arm', 'below.', 'giant', 'wrapped', 'UNDER!',
  'steal', 'lunch.', 'time,', 'fought', 'nobody', 'saw', 'photos',
]);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood a beat: splashes, an alarmed call and a
 * sting for the hook; lapping water, a far gull and a soft ding in the
 * harbour; a low drop and slow thumps as the arm comes up; a lash, a lunge
 * and a big splash for the pull under, then bubbles; a squawk, a whoosh and
 * a click for the stolen sandwich; a cheer for the lunch that fought back;
 * two boops for the doubters; the shutter and a ding for the photos, and the
 * splash that runs into frame 1.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Shock: the struggle, an alarmed call, a sting on "OCTOPUS…".
  cue('splash', 0.04, 1.1, 0.09, 0.2),
  cue('clang', AT.octopus, 1.3, 0.07),
  cue('squawk', AT.octopus + 0.35, 1.5, 0.07, 0.3),
  cue('splash', AT.seagull - 0.1, 1.2, 0.08, -0.2),
  cue('squawk', AT.seagull + 0.25, 1.65, 0.06, 0.3),
  // Calm harbour: lapping water, a far gull, a soft ding on the name.
  cue('splash', CUTS.harbour + 0.05, 0.55, 0.06, -0.3),
  cue('powerup', AT.victoria, 1.9, 0.05),
  cue('squawk', AT.victoria + 0.5, 2.3, 0.03, 0.5),
  cue('splash', CUTS.float + 0.3, 0.5, 0.05, 0.3),
  cue('splash', AT.breakwater + 0.2, 0.5, 0.05, -0.3),
  // Creepy: a low drop, slow thumps as the arm rises.
  cue('drop', CUTS.arm, 0.45, 0.09),
  cue('boom', AT.arm, 0.5, 0.06),
  cue('boom', AT.below, 0.46, 0.07),
  // Dramatic: the lash of the arms, the lunge, the big splash under.
  cue('lash', AT.wrapped, 0.9, 0.08, 0.1),
  cue('splash', AT.wrapped + 0.1, 1.0, 0.08),
  cue('lunge', AT.pulled, 0.8, 0.09),
  cue('splash', AT.under - 0.05, 0.75, 0.11),
  cue('boom', AT.under, 0.6, 0.07),
  cue('suck', CUTS.gone + 0.05, 1.3, 0.06),
  // Cheeky: a squawk, a whoosh on "steal", a click on "lunch.".
  cue('squawk', CUTS.steal + 0.05, 1.6, 0.07, -0.2),
  cue('dash', AT.steal, 1.2, 0.08, 0.2),
  cue('click', AT.lunch, 1.6, 0.08),
  // Triumph: a cheer on "fought back!".
  cue('grow', AT.fought - 0.05, 1.1, 0.07),
  cue('powerup', AT.back, 1.4, 0.08),
  cue('clang', AT.back + 0.05, 1.6, 0.05),
  // Mischievous: two boops on "nobody", a sly note on "believed".
  cue('click', AT.nobody, 1.7, 0.08, -0.2),
  cue('click', AT.nobody + 0.16, 1.35, 0.08, 0.2),
  cue('spotted', AT.believed, 1.2, 0.06),
  // The photos: the shutter twice, a ding, then the splash into frame 1.
  cue('click', AT.photos - 0.02, 0.8, 0.1),
  cue('click', AT.photos + 0.1, 0.9, 0.08),
  cue('powerup', AT.photos + 0.05, 2.0, 0.05),
  cue('splash', AT.of + 0.15, 1.05, 0.08, 0.2),
];
