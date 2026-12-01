import type { SfxId } from '../../../src/audio/recipes';
import { AT, CHUCKLE_AT, CUTS, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  tag: { y: 455, size: 170 },
  variety: { y: 400, size: 92 },
  tongue: { y: 1060, size: 84 },
  spines: { y: 400, size: 84 },
  caption: { y: 1200, size: 96 },
} as const;

/** The credit, small, just under the caption in every frame (where the other shorts put it). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46, alpha: 0.8 } as const;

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
export const KEY_WORDS = new Set(['62', 'ONE', 'beak!', 'puffin', '10.', 'record', '62!', 'sand', 'eels…', 'rockling,', 'variety.', 'tongue', 'SPINES', 'next', 'one…', 'rest!', 'four', 'drinks', 'tray.']);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** A quick run of pops as the eels crowd into the bill (faster and higher as the counter rolls). */
const pops = (from: number, to: number, n: number): SoundCue[] =>
  Array.from({ length: n }, (_, i) => {
    const v = i / (n - 1);
    const at = from + (to - from) * (v < 0.5 ? Math.sqrt(v / 2) : 1 - Math.sqrt((1 - v) / 2));
    return cue('eat', at, 1.1 + 0.9 * v, 0.06, i % 2 ? 0.25 : -0.25);
  });

/**
 * Quiet under the voice, one mood a beat: wind and a gull for the cliff and a
 * bright sting on the hook; a soft click for the "10" tag; a run of pops as
 * the counter rolls, then a clang and a cheer on "62!"; a sly sting and a
 * boop for the rockling's ring and the wink; clicks for the diagram's labels;
 * a splash, bubbles and a lunge under water; clinks and a drop for the
 * wobbling glasses and a buzz on the struck tray; a sly sting into frame 1.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1: the cliff's wind, a far gull, a bright sting on "ONE".
  cue('rustle', 0.05, 0.6, 0.05, -0.3),
  cue('powerup', AT.one, 1.7, 0.08),
  cue('squawk', 1.4, 2.4, 0.025, 0.6),
  cue('rustle', 2.2, 0.55, 0.04, 0.3),
  // Curious: a click as the tag pops up on "10".
  cue('click', AT.ten, 1.5, 0.09),
  cue('rustle', CUTS.ten + 0.4, 0.6, 0.04, -0.3),
  // Surprised: the record's rosette, a run of pops as the eels crowd in, a clang and a cheer on "62!".
  cue('spotted', AT.record, 1.2, 0.07),
  ...pops(AT.record + 0.04, AT.r62 + 0.42, 14),
  cue('clang', AT.r62, 1.4, 0.09),
  cue('win', AT.r62 + 0.15, 1.2, 0.07),
  // The chuckle: a sly sting, a shimmer on "sand eels", the ring and a boop for the wink.
  cue('spotted', CHUCKLE_AT, 1.5, 0.06, 0.2),
  cue('powerup', AT.sand, 2.1, 0.05, -0.2),
  cue('lash', AT.rockling - 0.05, 1.6, 0.06, 0.2),
  cue('click', AT.variety + 0.05, 1.9, 0.08, -0.2),
  // Curious: the diagram opens with a soft whoosh; a click on each label; a squeak of the tongue's press.
  cue('dash', CUTS.spines, 1.5, 0.05),
  cue('click', AT.tongue, 1.3, 0.08, -0.3),
  cue('suck', AT.tongue + 0.15, 1.4, 0.06, -0.2),
  cue('click', AT.spines, 1.6, 0.08, 0.3),
  cue('zap', AT.spines + 0.05, 2.0, 0.03, 0.3),
  // Dramatic: the plunge, bubbles, the lunge and the snap on "catches"; the load stays put.
  cue('splash', CUTS.dive, 0.8, 0.09),
  cue('suck', CUTS.dive + 0.35, 0.6, 0.05, -0.2),
  cue('lunge', AT.catches - 0.12, 0.9, 0.1, 0.2),
  cue('eatBig', AT.catches + 0.1, 1.1, 0.09, 0.2),
  cue('suck', AT.next + 0.25, 0.7, 0.05, -0.2),
  cue('powerup', AT.rest, 1.3, 0.06),
  // Sarcastic: glasses clinking as they wobble, a drip, a buzz as the tray is struck out.
  cue('clang', CUTS.drinks + 0.12, 2.6, 0.035, -0.3),
  cue('clang', AT.you + 0.1, 2.8, 0.035, 0.3),
  cue('clang', AT.four, 2.5, 0.04, -0.3),
  cue('drop', AT.drinks + 0.1, 1.4, 0.06, 0.2),
  cue('clang', AT.drinks + 0.35, 2.7, 0.035, 0.3),
  cue('yuck', AT.tray + 0.12, 1.2, 0.06),
  // Mischief: a sly sting as it cuts back to the cliff, the wind again.
  cue('spotted', CUTS.hook + 0.05, 1.3, 0.07, 0.2),
  cue('rustle', CUTS.hook + 0.3, 0.6, 0.05, -0.3),
  cue('squawk', AT.this, 2.3, 0.025, 0.6),
];
