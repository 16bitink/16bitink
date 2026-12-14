import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  tag: { y: 420, size: 120 },
  tagSub: { y: 506, size: 70 },
  caption: { y: 1205, size: 96 },
} as const;

/** The credit, small, just under the caption: in from 40% of the loop, gone 0.6 s before the loop point (credit.ts's timing). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

/** The tonnage tag, both systems: 80 m³ of sea water ≈ 80 metric tonnes ≈ 88 US (short) tons. */
export const TAG = { main: '≈ 80 tonnes', sub: '88 US tons' } as const;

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
  'THIS', 'mouth', 'crowd', 'people…', 'NEVER', 'you.', 'gulp', 'blue', 'eighty', 'tons', 'krill,', 'heavy', 'itself!',
  'throat', 'Tiny.', 'krill', 'finger.', 'ONE', 'person…', 'sperm', 'whale!', 'pray',
]);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** Krill popping into the mouth: a run of soft, high pops. */
const pops = (from: number, to: number, n: number): SoundCue[] =>
  Array.from({ length: n }, (_, i) => cue('eat', from + ((to - from) * i) / (n - 1), 1.7 + 0.5 * (i % 3) / 2, 0.035, i % 2 ? 0.3 : -0.3));

/**
 * Quiet under the voice, one mood a beat: a deep slow swell for the awe of
 * frame 1; a sly sting and a click as the hand points; the lunge, a long low
 * suck and krill pops for the gulp, a bright powerup on the tag; a clang and
 * a win ding as the balance settles; a buzz, a boop as the throat shrinks and
 * a bonk for the diver; tiny clicks for the krill and finger; a boom and a
 * zap of a sting for the sperm whale; a wry rustle and a hush for the prayer.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Awe: a deep swell under frame 1, bubbles round the crowd.
  cue('suck', 0.02, 0.35, 0.05),
  cue('rustle', 0.6, 0.5, 0.04, -0.3),
  cue('rustle', 1.8, 0.45, 0.035, 0.3),
  // Teasing: a sly sting on "NEVER", a click as the finger lands on "you".
  cue('spotted', AT.never - 0.05, 1.4, 0.07, -0.2),
  cue('dash', AT.never + 0.05, 1.6, 0.04, -0.4),
  cue('click', AT.you, 1.6, 0.09),
  // Wow: the lunge, the long low inrush, krill pops, a powerup on the tag.
  cue('lunge', CUTS.gulp + 0.05, 0.75, 0.1),
  cue('suck', AT.gulp - 0.05, 0.45, 0.09),
  cue('splash', AT.gulp + 0.1, 0.6, 0.06, 0.2),
  ...pops(AT.gulp + 0.3, AT.tons, 10),
  cue('powerup', AT.eighty, 1.2, 0.08),
  cue('eatBig', AT.krill, 0.7, 0.07, 0.2),
  // Comic: the beam creaks, a clang, a win ding as it settles level.
  cue('drop', CUTS.scale + 0.05, 0.9, 0.06),
  cue('clang', AT.heavy, 1.8, 0.04, -0.3),
  cue('clang', AT.itself, 2.2, 0.07),
  cue('win', AT.itself + 0.08, 1.3, 0.07),
  // Letdown: a low buzz on the throat, a boop as it shrinks, a bonk.
  cue('dash', CUTS.throat, 0.7, 0.05),
  cue('click', AT.throat, 1.2, 0.08),
  cue('yuck', AT.tiny - 0.02, 1.6, 0.06),
  cue('smash', AT.tiny + 0.03, 1.9, 0.05, 0.2),
  cue('hurt', AT.tiny + 0.05, 1.5, 0.05, 0.2),
  // Small and funny: a tiny pop for the krill, a click for the finger, two ticks for the marks.
  cue('eat', AT.krill2, 2.2, 0.06, 0.2),
  cue('click', AT.size, 1.9, 0.06, -0.2),
  cue('click', AT.finger + 0.05, 2.3, 0.05, -0.3),
  cue('click', AT.finger + 0.15, 2.3, 0.05, 0.3),
  // Shock: a low boom as the dark whale looms, a sting and a zap on "sperm whale!".
  cue('boom', CUTS.sperm + 0.05, 0.5, 0.07),
  cue('suck', AT.ONE, 0.4, 0.06),
  cue('spotted', AT.person, 0.9, 0.06),
  cue('boom', AT.sperm - 0.04, 0.8, 0.09),
  cue('zap', AT.sperm, 1.3, 0.04),
  cue('lose', AT.spermWhale + 0.1, 1.2, 0.05),
  // Sarcastic: a wry rustle, a soft sly sting on "pray", the swell of frame 1 coming back.
  cue('rustle', CUTS.pray + 0.05, 0.6, 0.05, -0.3),
  cue('spotted', AT.pray, 1.7, 0.05, 0.2),
  cue('suck', LOOP_S - 0.9, 0.35, 0.04),
];
