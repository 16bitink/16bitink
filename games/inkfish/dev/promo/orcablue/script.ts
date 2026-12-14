import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  place: { y: 700, size: 58 },
  year: { y: 830, size: 92 },
  stamp: { y: 920, size: 88 },
  caption: { y: 1200, size: 96 },
} as const;

/** The credit, small, just under the caption; it fades in 40% of the way through and is gone before the loop point (credit.ts). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

export interface Line {
  readonly words: readonly Word[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The voiceover cut into short phrases: at most four words and 18 letters, broken after punctuation. */
export const LINES: readonly Line[] = (() => {
  const groups: Word[][] = [];
  for (const w of WORDS) {
    const last = groups[groups.length - 1];
    const prev = last?.[last.length - 1];
    const full = !last || last.length >= 4 || /[.,!?…]$/.test(prev!.text) || [...last, w].map((x) => x.text).join(' ').length > 18;
    if (full) groups.push([w]);
    else last.push(w);
  }
  return groups.map((g, i) => ({
    words: g,
    from: i === 0 ? 0 : g[0]!.start / TEMPO,
    to: i + 1 < groups.length ? groups[i + 1]![0]!.start / TEMPO : LOOP_S,
  }));
})();

/** The line on screen at time t, and the word being spoken in it (-1: none yet). */
export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.find((l) => u >= l.from && u < l.to);
  if (!line) return null;
  let word = -1;
  line.words.forEach((w, i) => {
    if (u >= w.start / TEMPO) word = i;
  });
  return { line, word };
}

/** Words that get the key colour whenever they are on screen (the nouns, the numbers and the payoffs). */
export const KEY_WORDS = new Set([
  'FOURTEEN', 'orcas!', 'biggest', 'Bremer', 'Bay,', 'Australia,', '2019,', 'killer', 'whales', 'blue', 'whale…', 'first', 'kill',
  'scientists', 'EVER', 'confirmed!', 'orca', 'mouth,', 'tongue.', 'FIFTY', 'orcas', 'dinner!', 'Biggest', 'Earth…',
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
 * Quiet under the voice, one mood a beat: a deep hit and rushing lunges for
 * the swarm; a low sting and a slow boom for the dread; waves, a gull and a
 * click for the coast; whooshes for the chase; shutter clicks, a sting and a
 * cheer for "confirmed!"; a slurp and a silly boop at the mouth; splashes, a
 * frenzy and a two-tone dinner bell; a grand swell for the whale alone;
 * bubbles as the pack slides back in.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Dramatic: a deep hit on "FOURTEEN", the pack rushing past, bubbles.
  cue('boom', AT.fourteen, 0.45, 0.09),
  cue('lunge', AT.fourteen + 0.25, 0.7, 0.07, -0.4),
  cue('lunge', AT.orcas + 0.1, 0.8, 0.07, 0.4),
  cue('suck', 0.6, 0.5, 0.04, 0.2),
  // Dread: a low sting, the dark coming in, a slow boom on "lived".
  cue('spotted', AT.biggest, 0.55, 0.07),
  cue('rustle', CUTS.against + 0.2, 0.35, 0.05, -0.2),
  cue('boom', AT.lived, 0.3, 0.07),
  // Curious documentary: waves on the shore, a far gull, a click for the card and the year.
  cue('splash', CUTS.coast + 0.02, 0.5, 0.05, -0.3),
  cue('squawk', CUTS.coast + 0.5, 2.3, 0.025, 0.5),
  cue('click', AT.bremer, 1.4, 0.08),
  cue('click', AT.year, 1.7, 0.08),
  cue('splash', AT.year + 0.4, 0.45, 0.04, 0.3),
  // Chase: whooshes as the pack closes, a lunge on "chased".
  cue('dash', CUTS.chase + 0.05, 0.8, 0.06, -0.3),
  cue('dash', AT.killer, 0.9, 0.06, 0.3),
  cue('lunge', AT.chased, 0.75, 0.08),
  cue('dash', AT.adult, 0.85, 0.05, -0.2),
  // Shock: the shutter on "scientists" and "confirmed!", a sting on "EVER", a stamp and a cheer.
  cue('splash', CUTS.boat + 0.05, 0.6, 0.04, 0.3),
  cue('click', AT.scientists + 0.1, 2.2, 0.09, 0.3),
  cue('spotted', AT.ever - 0.05, 1.3, 0.08),
  cue('click', AT.confirmed + 0.08, 2.4, 0.1, 0.3),
  cue('smash', AT.confirmed + 0.02, 1.4, 0.06),
  cue('powerup', AT.confirmed + 0.2, 1.2, 0.06),
  // Comic: the orca swims up, a slurp as it noses in, a silly boop on "tongue".
  cue('dash', CUTS.maw + 0.05, 1.1, 0.04, 0.4),
  cue('suck', AT.into, 1.1, 0.07, 0.2),
  cue('click', AT.mouth + 0.1, 2.6, 0.06),
  cue('spotted', AT.presumably, 1.8, 0.05, 0.2),
  cue('click', AT.tongue + 0.05, 1.2, 0.08),
  cue('drop', AT.tongue + 0.25, 1.8, 0.05),
  // Wild: splashes from every side, a frenzy on "FIFTY", the dinner bell ringing twice.
  cue('splash', CUTS.dinner + 0.02, 0.8, 0.07, -0.4),
  cue('dash', CUTS.dinner + 0.3, 1.0, 0.05, 0.4),
  cue('splash', AT.fifty - 0.1, 0.9, 0.06, 0.4),
  cue('frenzy', AT.fifty, 1.0, 0.06),
  cue('dash', AT.orcas2, 1.2, 0.05, -0.4),
  cue('clang', AT.dinner, 2.6, 0.06, -0.15),
  cue('clang', AT.dinner + 0.22, 2.2, 0.06, 0.15),
  // Sarcastic: a grand swell for the whale alone, a click on "Earth".
  cue('powerup', CUTS.alone + 0.02, 0.6, 0.06),
  cue('win', CUTS.alone + 0.15, 0.7, 0.04),
  cue('click', AT.earth, 1.5, 0.07),
  // Soft: bubbles and a hush as the pack slides back in.
  cue('suck', CUTS.back + 0.1, 0.5, 0.05, -0.3),
  cue('rustle', AT.upAgainst - 0.3, 0.4, 0.04, 0.3),
  cue('dash', LOOP_S - 0.7, 0.6, 0.04, -0.3),
];
