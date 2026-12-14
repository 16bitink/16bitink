import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, DROP_AT, GRAB_AT, LOOP_S, SWEEP_AT, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  year2024: { x: 270, y: 450, size: 170 },
  banner: { y: 1010, size: 62 },
  date: { size: 56 },
  quote: { size: 82 },
  caption: { y: 1215, size: 96 },
} as const;

/** The credit, small, under the caption (fades in 40% through, gone before the loop point). */
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1300, size: 46, alpha: 0.8 } as const;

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
    const full = !last || last.length >= 4 || /[.,!?…"]$/.test(prev!.text) || [...last, w].map((x) => x.text).join(' ').length > 18;
    if (full) groups.push([w]);
    else last.push(w);
  }
  return groups.map((g, i) => ({
    words: g,
    from: i === 0 ? 0 : g[0]!.start / TEMPO,
    to: i + 1 < groups.length ? groups[i + 1]![0]!.start / TEMPO : LOOP_S,
  }));
})();

/** The line on screen at time t, and the last word spoken in it (-1: none yet). */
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

/** The words in red: the twist and the nouns that carry it. */
export const KEY_WORDS = new Set(['THIEF!', 'osprey', 'fish.', 'bald', 'eagle…', 'DROPS', 'mid-air!', 'Franklin', '1784', '"a', 'bird', 'bad', 'moral', 'character"!', '2024,', 'OFFICIAL', 'anyway.']);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood a beat: the osprey's cry and a slam on "THIEF" (shock); a splash and a
 * bright ding (proud); a low drop and a boom as the eagle comes (menace); whooshes, a clang on "DROPS", the
 * fish's fall and a smash on the grab (action); paper and a comic sting under the quote (laugh); a win
 * fanfare and a frenzy on "OFFICIAL" (triumph); a losing sting under the facepalm and a whoosh back to
 * frame 1 (sarcastic). Wind runs under the sky shots (audio.ts).
 */
export const SOUNDS: readonly SoundCue[] = [
  // Shock: the osprey cries, a slam on "THIEF!".
  cue('squawk', 0.12, 2.6, 0.05, 0.3),
  cue('spotted', AT.thief - 0.03, 1.2, 0.08),
  cue('smash', AT.thief, 1.3, 0.08),
  // Proud and sunny: the splash, the climb, a bright ding on "fish".
  cue('splash', CUTS.catch + 0.02, 0.8, 0.09, -0.2),
  cue('splash', CUTS.catch + 0.3, 1.1, 0.05, 0.2),
  cue('squawk', AT.osprey + 0.1, 2.9, 0.04, 0.2),
  cue('powerup', AT.fish, 1.7, 0.08),
  // Menace: a low drop, a boom as the eagle looms.
  cue('drop', CUTS.menace + 0.05, 0.45, 0.09),
  cue('boom', AT.bald, 0.7, 0.08),
  cue('lunge', AT.eagle, 0.7, 0.06, -0.3),
  // Action: the chase, the drop, the fall, the grab.
  cue('dash', CUTS.chase + 0.05, 0.9, 0.08),
  cue('lash', AT.chases + 0.1, 1.3, 0.05, -0.3),
  cue('squawk', AT.drops - 0.05, 2.7, 0.06, 0.3),
  cue('clang', DROP_AT, 1.3, 0.06),
  cue('dash', DROP_AT + 0.1, 1.5, 0.06, 0.2),
  cue('lunge', AT.snatches - 0.1, 1.0, 0.07, -0.2),
  cue('smash', GRAB_AT, 1.2, 0.09),
  cue('win', AT.midair + 0.1, 1.4, 0.05),
  // Laugh: paper, the scratch of the quill on the date, a comic sting on "character".
  cue('rustle', CUTS.franklin + 0.05, 1.0, 0.07),
  cue('click', AT.year, 1.6, 0.06),
  cue('rustle', AT.year - 0.3, 1.3, 0.06),
  cue('click', AT.bad, 2.0, 0.05),
  cue('yuck', AT.character + 0.2, 1.1, 0.06),
  // Triumph: a fanfare on "2024", a frenzy on "OFFICIAL".
  cue('win', AT.y2024, 1.0, 0.08),
  cue('grow', AT.y2024 + 0.4, 1.2, 0.06),
  cue('frenzy', AT.official, 1.1, 0.07),
  cue('powerup', AT.anyway, 1.3, 0.05),
  // Sarcastic: a soft slap, a losing sting, the whoosh back to frame 1.
  cue('click', CUTS.palm + 0.15, 0.6, 0.08),
  cue('lose', AT.ben2, 1.0, 0.07),
  cue('dash', SWEEP_AT, 0.9, 0.08),
  cue('squawk', LOOP_S - 0.12, 2.6, 0.03, 0.3),
];
