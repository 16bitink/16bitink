import type { SfxId } from '../../../src/audio/recipes';
import { AT, CUTS, LOOP_S, SPLASHES, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  place: { y: 420, size: 120 },
  fishTag: { y: 1090, size: 84 },
  stamp: { y: 640, size: 150 },
  count: { y: 450, size: 150 },
  catches: { y: 545, size: 78 },
  days: { y: 1010, size: 78 },
  bang: { size: 200 },
  caption: { y: 1215, size: 92 },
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

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood a beat: spray falling and a high chirp for
 * the hook; soft water and far chirps, a low drop for the nervous lake and the
 * shape under it; a crash, a boom and a splash on "LAUNCHES", a snap on
 * "grabs", the splash back in; a power-up on "2014", REC beeps and a win sting
 * on "first time"; ticks as the count climbs, a clang on "300", a chime per
 * day; a whoosh for the skim, a startled sting and chirp on "Bad idea"; a low
 * lurking drop and a lunge for "down there", the burst's splash on the seam.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Hook: the spray coming down, the swallow's chirp.
  cue('splash', 0.05, 1.3, 0.05, -0.2),
  cue('squawk', 0.3, 3.4, 0.03, 0.3),
  cue('drop', 1.0, 1.6, 0.04, -0.3),
  cue('powerup', AT.air, 1.5, 0.05),
  // Nervous lake: lapping, far chirps, a low drop as the shape appears.
  ...[0, 1, 2].map((i) => cue('splash', CUTS.lake + 0.2 + i * 1.2, 0.4 + i * 0.05, 0.035, i % 2 ? 0.4 : -0.4)),
  cue('squawk', AT.swallows + 0.1, 3.6, 0.025, -0.5),
  cue('squawk', AT.swallows + 0.9, 3.2, 0.02, 0.5),
  cue('drop', AT.tigerfish - 0.1, 0.45, 0.08),
  cue('spotted', AT.tigerfish + 0.05, 0.9, 0.05),
  // Excited leap: crash and boom on the burst, the bird's alarm, the snap, the splash back in.
  cue('smash', SPLASHES[0]!.at, 1.1, 0.09),
  cue('boom', SPLASHES[0]!.at + 0.01, 1.3, 0.06),
  cue('splash', SPLASHES[0]!.at + 0.02, 0.8, 0.09),
  cue('squawk', 7.3, 3.5, 0.04, 0.3),
  cue('lash', AT.grabs + 0.05, 1.5, 0.08),
  cue('clang', AT.grabs + 0.06, 1.8, 0.04),
  cue('splash', SPLASHES[2]!.at, 0.7, 0.1),
  cue('boom', SPLASHES[2]!.at + 0.01, 0.9, 0.05),
  // Excited discovery: a power-up on "2014", REC beeps, a win sting on "first".
  cue('powerup', AT.y2014, 1.3, 0.06),
  cue('click', AT.filmed, 2.4, 0.06),
  cue('click', AT.filmed + 0.12, 2.4, 0.06),
  cue('win', AT.first, 1.2, 0.06),
  cue('smash', AT.first + 0.15, 1.6, 0.05),
  // Curious count: ticks as the marks fill, a clang on "300", a chime per few days.
  ...Array.from({ length: 10 }, (_, i) => cue('click', AT.counted + i * 0.11, 1.6 + i * 0.08, 0.045)),
  cue('clang', AT.n300 + 0.4, 1.2, 0.06),
  ...Array.from({ length: 5 }, (_, i) => cue('eat', AT.days + i * 0.14, 2.0 + i * 0.12, 0.035)),
  // Sarcastic: the swallow whooshing in low, a startled sting and chirp on "Bad idea".
  cue('dash', AT.flying - 0.05, 1.2, 0.07),
  cue('spotted', AT.bad, 1.4, 0.07),
  cue('squawk', AT.bad + 0.05, 3.6, 0.04),
  cue('dash', AT.bad + 0.15, 1.6, 0.05),
  // Mischief: a low lurking drop "down there", the lunge, the splash of the burst over the seam.
  cue('drop', AT.because + 0.05, 0.4, 0.09),
  cue('lunge', AT.down + 0.1, 0.8, 0.07),
  cue('splash', SPLASHES[3]!.at, 0.8, 0.09),
  cue('smash', SPLASHES[3]!.at + 0.01, 1.1, 0.07),
  cue('lash', LOOP_S - 0.1, 1.5, 0.06),
];
