import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 1185, size: 96 },
  credit: { y: 1292, size: 46 },
} as const;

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

/** Words that get the key colour whenever they are on screen (the nouns and the payoffs). */
export const KEY_WORDS = new Set(['pelican', 'PIGEON…', 'pigeon…', 'London!', 'London…', 'photographer', 'pouch,', 'TWENTY', 'GULP!', 'Gone.', 'unheard', 'birds', 'watch', 'out,']);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** The clock's ticks over the hold, quickening as "TWENTY" lands. */
const ticks = (): SoundCue[] => {
  const out: SoundCue[] = [];
  let t = AT.and;
  let gap = 0.42;
  let i = 0;
  while (t < AT.then - 0.1) {
    out.push(cue('click', t, i % 2 ? 1.9 : 2.2, 0.06, i % 2 ? 0.2 : -0.2));
    t += gap;
    gap = Math.max(0.16, gap * 0.93);
    i++;
  }
  return out;
};

/**
 * Quiet under the voice, one mood a beat: a sting and the pouch's shuffle for
 * the hook, park birds and coos, the shutter's clicks, a lunge and a snap for
 * the grab, the clock ticking for the nervous hold, a low drop as the head
 * tips, the gulp, a light pop for "Gone.", a sly sting for the staring
 * pigeons, crumbs and coos for the feeding, a falling drop under the shadow
 * and the lunge that lands on the loop's first frame.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1 (surprised): a bright sting on "PIGEON", the pouch shifting.
  cue('rustle', 0.05, 1.4, 0.07, -0.1),
  cue('spotted', AT.pigeon, 1.2, 0.09),
  cue('rustle', 1.6, 1.3, 0.06, 0.1),
  cue('powerup', AT.london, 1.6, 0.07),
  // Curious: park birds, a coo.
  cue('squawk', CUTS.park + 0.2, 2.6, 0.03, -0.5),
  cue('squawk', AT.park + 0.3, 3.0, 0.025, 0.5),
  cue('rustle', AT.year, 1.6, 0.05, -0.3),
  // The photographer: footsteps, two shutter clicks.
  ...[0, 1, 2].map((i) => cue('rustle', CUTS.photo + 0.1 + i * 0.28, 1.2 + (i % 2) * 0.1, 0.05, -0.4)),
  cue('click', AT.watched, 1.2, 0.1, -0.3),
  cue('click', AT.watched + 0.12, 1.4, 0.07, -0.3),
  // The grab (shock): the lunge, the snap, a shutter.
  cue('lunge', AT.grab - 0.25, 0.9, 0.1),
  cue('clang', AT.grab + 0.12, 1.6, 0.08),
  cue('click', AT.grab + 0.05, 1.2, 0.08, -0.3),
  cue('splash', AT.grab + 0.2, 1.8, 0.04, 0.2),
  cue('rustle', AT.pigeon2 + 0.1, 1.5, 0.06),
  // Nervous: the clock ticks, the pouch shifts.
  ...ticks(),
  cue('rustle', AT.pouch, 1.4, 0.06, 0.1),
  cue('spotted', AT.twenty, 0.9, 0.08),
  // Dramatic: a low drop as the head tips back, the gulp.
  cue('drop', AT.then, 0.5, 0.1),
  cue('boom', AT.back, 0.6, 0.06),
  cue('suck', AT.gulp, 0.7, 0.14),
  cue('eatBig', AT.gulp + 0.08, 0.8, 0.12),
  // "Gone." (chuckles): a light pop.
  cue('powerup', AT.gone, 2.0, 0.06),
  // Sarcastic: a sly sting as the pigeons stare.
  cue('spotted', AT.experts, 1.5, 0.08, -0.2),
  cue('click', AT.unheard, 1.0, 0.07, 0.2),
  // Mischievous: crumbs, coos, footsteps of the flock.
  cue('rustle', AT.feed, 2.2, 0.07, 0.3),
  cue('rustle', AT.feed + 0.25, 2.4, 0.05, -0.2),
  cue('squawk', AT.birds, 2.8, 0.025, -0.4),
  // The shadow (threat): a falling drop, the lunge into frame 1.
  cue('drop', AT.watch - 0.1, 0.45, 0.1),
  cue('lunge', CUTS.back - 0.05, 0.85, 0.1),
  cue('dash', CUTS.back + 0.05, 1.2, 0.06),
];
