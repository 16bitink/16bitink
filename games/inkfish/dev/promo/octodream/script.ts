import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, INK_AT, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 1205, size: 100 },
} as const;

/** The credit, small, just under the caption: in from 40% of the loop, gone 0.6 s before the loop point (credit.ts's timing). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

export interface Line {
  readonly words: readonly Word[];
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

/** Words that get the key colour whenever they are on screen (the nouns and the payoffs). */
export const KEY_WORDS = new Set([
  'octopus…', 'SLEEPS.', 'color!', 'Pale…', 'dark…', 'flashing', 'patterns!', 'brain', 'awake…', 'DREAMING.', 'crabs,', 'sharks!', 'cat', 'twitches', 'show,',
]);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** Ticks as the skin flashes: `n` quick clicks from `from` to `to`, pitch alternating. */
const ticks = (from: number, to: number, n: number, gain: number): SoundCue[] =>
  Array.from({ length: n }, (_, i) => cue('click', from + ((to - from) * i) / (n - 1), 1.4 + 0.5 * (i % 3), gain, i % 2 ? 0.3 : -0.3));

/**
 * Quiet under the voice, one mood a beat: a deep slow swell for the curious
 * hook; a gasp's sting and a zap as the colour starts; a ding on "Pale", a
 * low thud on "dark", a run of ticks for the flashing; a hum and a rising
 * ping for the brain; a soft swell for the dream; happy pops for the crab,
 * a boom and a splash for the shark; soft pats for the cat; a swish for the
 * curtain.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('suck', 0.02, 0.35, 0.05),
  cue('rustle', 0.9, 0.5, 0.04, -0.3),
  cue('rustle', 2.1, 0.45, 0.035, 0.3),
  cue('spotted', AT.its1 - 0.02, 1.5, 0.07),
  cue('zap', AT.changing, 1.4, 0.04),
  ...ticks(AT.color - 0.4, AT.color + 0.1, 4, 0.03),
  cue('win', AT.pale, 1.6, 0.05),
  cue('boom', AT.dark, 0.6, 0.06),
  ...ticks(AT.then2, AT.patterns + 0.35, 11, 0.035),
  cue('powerup', AT.patterns, 1.3, 0.05),
  cue('dash', CUTS.brain, 0.7, 0.04),
  cue('suck', AT.scientists, 0.45, 0.05),
  cue('powerup', AT.brain, 1.0, 0.06),
  ...ticks(AT.looks, AT.awake, 8, 0.03),
  cue('win', AT.awake - 0.1, 1.4, 0.05),
  cue('suck', CUTS.dream, 0.4, 0.06),
  cue('rustle', AT.maybe, 0.6, 0.05, -0.2),
  cue('spotted', AT.dreaming, 0.8, 0.05),
  cue('eat', AT.crabs, 2.0, 0.07, 0.2),
  cue('eat', AT.crabs + 0.28, 2.3, 0.06, -0.2),
  cue('eat', AT.crabs + 0.56, 2.1, 0.06, 0.2),
  cue('click', AT.crabs + 0.2, 1.6, 0.05),
  cue('boom', AT.not, 0.5, 0.07),
  cue('lunge', AT.not + 0.05, 0.8, 0.07, 0.3),
  cue('hurt', AT.sharks, 1.5, 0.05),
  cue('splash', INK_AT, 0.6, 0.07),
  cue('dash', INK_AT + 0.15, 1.0, 0.04, 0.4),
  cue('rustle', CUTS.cat + 0.05, 0.7, 0.05),
  cue('click', AT.cat, 0.8, 0.04),
  cue('drop', AT.twitches, 1.2, 0.06),
  cue('drop', AT.twitches + 0.18, 1.4, 0.05),
  cue('drop', AT.twitches + 0.36, 1.2, 0.045),
  cue('suck', CUTS.stage, 0.5, 0.04),
  cue('rustle', AT.forThe, 0.6, 0.07, -0.4),
  cue('rustle', AT.forThe + 0.1, 0.7, 0.07, 0.4),
  cue('win', AT.show - 0.2, 1.1, 0.04),
  cue('suck', LOOP_S - 0.9, 0.35, 0.04),
];
