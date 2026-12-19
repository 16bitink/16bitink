import type { SfxId } from '../../../src/audio/recipes';
import { AT, BUILD, CUTS, LOOP_S, POOF_AT, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 1205, size: 96 },
  day: { y: 505, size: 84 },
  chip: { y: 1010, size: 112 },
  measure: { y: 640, size: 118 },
} as const;

/** The credit, small, just under the caption: in from 40% of the loop, gone 0.6 s before the loop point (credit.ts's timing). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

/** The size labels, both systems, as spoken. */
export const LABELS = { inches: '5 in', cm: '12 cm', feet: '6 ft', metres: '2 m' } as const;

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

/** The line on screen at time t. */
export function captionAt(t: number): Line | null {
  const u = wrap(t);
  return LINES.find((l) => u >= l.from && u < l.to) ?? null;
}

/** Words that get the key colour whenever they are on screen (the nouns, the numbers and the payoffs). */
export const KEY_WORDS = new Set([
  'THAT!', 'pufferfish', 'five', 'inches', 'twelve', 'centimeters…', 'week', 'circle', 'six', 'feet', 'two', 'meters!', 'female,', 'eggs', 'middle!', 'date…',
]);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** Soft ticks, one per day of the week, climbing in pitch. */
const days = (from: number, to: number, n: number, pitch: number): SoundCue[] =>
  Array.from({ length: n }, (_, i) => cue('click', from + ((to - from) * i) / n, pitch + 0.08 * i, 0.07, i % 2 ? 0.3 : -0.3));

/**
 * Quiet under the voice, one mood a beat: a soft swell and a rustle for the
 * awe of frame 1; a blip and a click as the size labels land; a dust puff and
 * a run of day ticks for the week; a ding as the circle closes and the measure
 * clicks; a droopy thud and a boop for the tired fish; flapping rustles with
 * splashes on the floor; a sweet rising sting for her; a pop per egg; a
 * powerup for the bow tie and a poof as it goes.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('suck', 0.02, 0.4, 0.05),
  cue('rustle', 0.7, 0.5, 0.04, -0.3),
  cue('rustle', 1.7, 0.45, 0.035, 0.3),
  cue('click', AT.pufferfish, 1.5, 0.07),
  cue('powerup', AT.five + 0.15, 1.4, 0.05),
  cue('click', AT.twelve + 0.15, 1.7, 0.07, 0.2),
  cue('splash', BUILD.dust + 0.05, 0.7, 0.07),
  cue('rustle', BUILD.dust + 0.15, 0.4, 0.06),
  ...days(BUILD.from, BUILD.to, 7, 1.3),
  cue('win', BUILD.to + 0.05, 1.2, 0.05),
  cue('click', AT.six + 0.25, 1.9, 0.08, -0.2),
  cue('click', AT.two + 0.12, 2.1, 0.08, 0.2),
  cue('yuck', CUTS.tired + 0.05, 1.5, 0.05),
  cue('hurt', CUTS.tired + 0.3, 1.4, 0.04, 0.2),
  cue('drop', CUTS.tired + 0.5, 1.6, 0.04, -0.2),
  ...Array.from({ length: 6 }, (_, i) => cue('rustle', CUTS.floor + 0.2 + i * 0.42, 0.7 + 0.1 * (i % 2), 0.05, i % 2 ? 0.25 : -0.25)),
  ...Array.from({ length: 4 }, (_, i) => cue('splash', CUTS.floor + 0.5 + i * 0.7, 0.9, 0.03, 0.2)),
  ...days(CUTS.floor + 0.1, CUTS.love - 0.1, 5, 1.5),
  cue('spotted', AT.female - 0.1, 1.5, 0.06, 0.3),
  cue('grow', AT.female + 0.1, 1.9, 0.04),
  cue('powerup', AT.scientists + 0.1, 1.6, 0.05),
  cue('click', AT.scientists + 0.5, 2.2, 0.06),
  cue('grow', AT.likes + 0.15, 1.7, 0.05),
  ...Array.from({ length: 11 }, (_, i) => cue('eat', AT.eggs + 0.08 * i + 0.12, 1.5 + 0.08 * (i % 5), 0.06, i % 2 ? 0.2 : -0.2)),
  cue('win', AT.middle + 0.15, 1.6, 0.06),
  cue('powerup', CUTS.date + 0.1, 1.8, 0.06),
  cue('click', CUTS.date + 0.5, 2.4, 0.05, -0.2),
  cue('spotted', AT.date - 0.2, 1.1, 0.05),
  cue('boom', POOF_AT + 0.02, 1.2, 0.05),
  cue('suck', POOF_AT + 0.1, 0.8, 0.05),
];
