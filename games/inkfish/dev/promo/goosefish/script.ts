import type { SfxId } from '../../../src/audio/recipes';
import { AT, BURP_AT, COUNT, CUTS, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */

/** Every text on the picture: baseline y and size, all inside the area the apps' buttons leave clear (y 270 to 1250). */
export const TEXT = {
  place: { y: 470, size: 104 },
  placeSub: { y: 555, size: 64 },
  gooseTag: { y: 420, size: 96 },
  monkTag: { y: 505, size: 70 },
  dovekieTag: { y: 600, size: 84 },
  burp: { size: 92 },
  countTag: { y: 380, size: 92 },
  depth: { y: 760, size: 72 },
  depthSub: { y: 835, size: 58 },
  question: { size: 170 },
  bang: { size: 170 },
  caption: { y: 1215, size: 92 },
} as const;

/** The game's credit, under the captions; it fades in 40% through and out before the loop point (../credit.ts's timing). */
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

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood a beat: a deep drop and a gulp under the
 * hook, the bird's squeak; lapping waves and a far gull for the boat, the net's
 * rustle and a spotted sting on "goosefish"; a burp, a squawk and a ding for the
 * dovekie; fourteen rising pops and a win sting for the count; a low drop and a
 * tick for the puzzle; a power-up for the scientist and a dash up the arrow;
 * the lunge's rush, the bird's alarm, a smash and splash on the grab; a click
 * and a bright ding for the binoculars; a lurking drop and a lunge into the seam.
 */
export const SOUNDS: readonly SoundCue[] = [
  // Shock: deep water, the gape, the bird's squeak.
  cue('drop', 0.02, 0.45, 0.07),
  cue('suck', 0.1, 0.8, 0.05),
  cue('squawk', 0.45, 3.4, 0.035, 0.2),
  cue('drop', AT.hundreds, 0.35, 0.08),
  // Documentary: waves on the hull, a far gull; the net coming in, a sting on "goosefish", a tick on "monkfish".
  ...[0, 1].map((i) => cue('splash', CUTS.boat + 0.1 + i * 0.7, 0.45 + i * 0.05, 0.05, i ? 0.4 : -0.4)),
  cue('squawk', AT.cape, 2.4, 0.02, 0.5),
  cue('rustle', CUTS.haul + 0.05, 0.9, 0.06, -0.3),
  cue('lash', CUTS.haul + 0.4, 0.8, 0.04, -0.3),
  cue('spotted', AT.goosefish + 0.1, 1.0, 0.06, 0.2),
  cue('click', AT.monkfish, 2.0, 0.05),
  // Wow: the cheeks puff, the burp, the startled squawk, a ding on "dovekies".
  cue('suck', AT.found - 0.05, 1.4, 0.04),
  cue('burp', BURP_AT, 1.0, 0.1),
  cue('squawk', BURP_AT + 0.08, 3.6, 0.045),
  cue('powerup', AT.dovekies, 1.6, 0.05),
  // Count: a rising pop per bird, a click per fish, a win sting at the end.
  ...Array.from({ length: COUNT }, (_, i) => cue('eat', AT.fourteen + i * 0.045, 1.6 + i * 0.06, 0.03, (i % 5) / 2 - 1)),
  ...Array.from({ length: 7 }, (_, i) => cue('click', AT.fish14 + i * 0.08, 1.2 + i * 0.08, 0.04)),
  cue('win', AT.fish14 + 0.7, 1.2, 0.05),
  // Puzzled: a low drop into the cross-section, a tick per question mark.
  cue('drop', CUTS.puzzle + 0.05, 0.6, 0.07),
  cue('click', AT.how, 1.0, 0.05),
  cue('click', AT.how + 0.45, 1.3, 0.04),
  // The idea: a power-up for the scientist, a dash up the arrow.
  cue('powerup', CUTS.idea + 0.05, 1.2, 0.05),
  cue('dash', AT.goose2, 1.4, 0.05),
  // Thrill: the rush up, the bird's alarm, the grab's smash and splash.
  cue('dash', CUTS.lunge, 0.8, 0.07),
  cue('lunge', AT.up, 0.9, 0.08),
  cue('squawk', AT.up + 0.22, 3.5, 0.045, 0.2),
  cue('smash', CUTS.grab, 1.1, 0.09),
  cue('splash', CUTS.grab + 0.01, 0.8, 0.1),
  cue('boom', CUTS.grab + 0.02, 1.2, 0.05),
  cue('suck', CUTS.grab + 0.2, 1.0, 0.05),
  // Cheeky: the binoculars' click, a far chirp, a bright ding on "bird-watching".
  cue('click', CUTS.watch + 0.15, 2.4, 0.05),
  cue('squawk', CUTS.watch + 0.9, 3.8, 0.02, -0.4),
  cue('eat', AT.watching, 2.2, 0.05),
  cue('powerup', AT.watching + 0.05, 1.8, 0.035),
  // "And then": a lurking drop, the rush in, the gulp over the seam.
  cue('drop', AT.andThen, 0.4, 0.08),
  cue('lunge', AT.then + 0.15, 0.8, 0.07),
  cue('suck', LOOP_S - 0.12, 0.8, 0.05),
];
