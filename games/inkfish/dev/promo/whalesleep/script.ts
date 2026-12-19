import type { SfxId } from '../../../src/audio/recipes';
import { AT, BUMP_T, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, inside the area the apps leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 1205, size: 100 },
  tag: { y: 1010, size: 120 },
  tagSub: { y: 1100, size: 80 },
  bonk: { y: 640, size: 220 },
  minutes: { y: 1000, size: 120 },
} as const;

/** The credit, small, just under the caption: in from 40% of the loop, gone 0.6 s before the loop point (credit.ts's timing). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

/** The measure beside the colonnade, both systems: a sperm whale is about 16 m / 52 ft. */
export const MEASURE = { main: '16 m', sub: '52 ft' } as const;
export const CLOCK_TAG = '10–15 min';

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
  'ASLEEP.', 'up!', 'sperm', 'pillars', 'ten', 'fifteen', 'boat', 'bumped', 'one!', 'THAT', 'wake-up', 'forest',
]);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** Clock ticks as the hand sweeps 10 to 15 minutes. */
const TICKS: readonly SoundCue[] = Array.from({ length: 12 }, (_, i) => cue('click', AT.just + 0.1 + i * 0.13, 1.4, 0.07, 0.15));
/** The boat's slow slap of water while it drifts. */
const LAPS: readonly SoundCue[] = Array.from({ length: 7 }, (_, i) => cue('rustle', AT.boat + i * 0.62, 0.7 + (i % 2) * 0.1, 0.06, -0.2 + i * 0.07));
/** The alarm's rattle. */
const RINGS: readonly SoundCue[] = Array.from({ length: 9 }, (_, i) => cue('zap', AT.wake + i * 0.11, 1.9 + (i % 2) * 0.25, 0.05, 0.3));

/**
 * Quiet under the voice, one mood a sentence: a deep boom for the hook,
 * a bouncy whoosh for "standing up", a slow creak as the plumb line settles,
 * a stone thud for the beam, clock ticks and a ding, the boat's lapping
 * water, the bump (smash, hurt, a "!"), a rattling alarm, and a low rumble
 * as the forest comes into view.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('boom', 0.05, 0.3, 0.12),
  cue('rustle', AT.asleep - 0.1, 0.6, 0.08, -0.2),
  cue('dash', AT.standing, 1.5, 0.09, 0.2),
  cue('powerup', AT.up, 1.3, 0.06),
  cue('suck', AT.scientists - 0.3, 0.6, 0.08),
  cue('click', AT.hanging, 0.8, 0.09, 0.3),
  cue('click', AT.hanging + 0.45, 0.8, 0.08, 0.3),
  cue('click', AT.hanging + 0.8, 0.8, 0.06, 0.3),
  cue('free', AT.straight + 0.55, 0.9, 0.08),
  cue('lunge', AT.like, 0.4, 0.1),
  cue('smash', AT.pillars + 0.16, 0.45, 0.12),
  cue('boom', AT.pillars + 0.17, 0.28, 0.1),
  cue('rustle', AT.just - 0.2, 1.0, 0.07),
  ...TICKS,
  cue('win', AT.time - 0.1, 1.2, 0.09),
  cue('splash', AT.boat - 0.4, 1.1, 0.07, -0.3),
  ...LAPS,
  cue('rustle', AT.react, 0.6, 0.07),
  cue('spotted', BUMP_T - 0.02, 0.8, 0.1),
  cue('smash', BUMP_T, 0.8, 0.14),
  cue('hurt', BUMP_T + 0.04, 0.9, 0.1),
  cue('boom', BUMP_T + 0.02, 0.3, 0.12),
  cue('splash', BUMP_T + 0.15, 0.8, 0.12, 0.2),
  cue('squawk', BUMP_T + 0.2, 1.3, 0.06, 0.4),
  cue('lash', BUMP_T + 0.4, 0.8, 0.07),
  ...RINGS,
  cue('lose', AT.call + 0.1, 0.9, 0.07),
  cue('dash', AT.so - 0.1, 0.6, 0.09),
  cue('boom', AT.forest - 0.3, 0.26, 0.1),
  cue('rustle', AT.forest, 0.7, 0.08, 0.2),
  cue('suck', AT.dont - 0.3, 0.5, 0.08),
  cue('boom', LOOP_S - 1.2, 0.3, 0.08),
];
