import notyouEnv from './voice/notyou.json';
import christmasEnv from './voice/christmas.json';
import fineEnv from './voice/fine.json';
import whiteEnv from './voice/white.json';
import notmeEnv from './voice/notme.json';
import presentEnv from './voice/present.json';
import socksEnv from './voice/socks.json';
import foreverEnv from './voice/forever.json';
import merryEnv from './voice/merry.json';
import type { SpeechWord } from '../devstory/lipsync';

/**
 * The nine voiced lines of the Christmas sequel, cut with ffmpeg from the owner-approved takes into voice/<id>.mp3
 * (6 ms fade in, 40 ms fade out):
 *   fish.mp3 (the golden fish, "Alfwyn"):  notyou 0-4.25 s (the groan 0.08-0.98 kept), fine 4.65-6.35 (the sigh kept),
 *                                          merry 6.50-7.84
 *   bear.mp3 (the bear, "Pip Bumblebottom"): christmas 0-2.28, white 2.50-4.50, notme 4.55-6.05, present 6.15-7.65,
 *                                          socks 7.85-8.85, forever 9.00-11.45
 * Clip edges from silencedetect -36 dB; word times (clip-relative) by eye from a 20 ms loudness strip of each take,
 * snapped to its dips. Envelopes: devstory/envelope.py per clip (30 fps). The groan and the sigh are not words: the
 * lip sync opens the mouth a little for any loud sound outside a word (devstory/lipsync.ts), so they still move it.
 */

export type LineId = 'notyou' | 'christmas' | 'fine' | 'white' | 'notme' | 'present' | 'socks' | 'forever' | 'merry';
export type Speaker = 'fish' | 'bear';

export interface Line {
  readonly id: LineId;
  readonly speaker: Speaker;
  /** Loop time the clip starts. */
  readonly at: number;
  /** Clip-relative word times; `text` is also what the bubble shows. */
  readonly words: readonly SpeechWord[];
  readonly envelope: readonly number[];
  /** Voice gain in the mix (socks and the sigh were read softer: -27/-28 LUFS against -19..-21; forever -24). */
  readonly gain: number;
}

const w = (text: string, start: number, end: number): SpeechWord => ({ text, start, end });

export const LINES: readonly Line[] = [
  {
    id: 'notyou', speaker: 'fish', at: 0, gain: 1, envelope: notyouEnv,
    words: [w('Oh', 1.0, 1.5), w('no.', 1.58, 2.18), w('Not', 2.6, 2.85), w('YOU', 2.96, 3.58), w('again!', 3.62, 4.08)],
  },
  {
    id: 'christmas', speaker: 'bear', at: 4.4, gain: 1, envelope: christmasEnv,
    words: [w("It's", 0.02, 0.2), w('CHRISTMAS!', 0.24, 1.04), w('Three', 1.2, 1.56), w('wishes!', 1.62, 2.2)],
  },
  {
    id: 'fine', speaker: 'fish', at: 6.82, gain: 1.6, envelope: fineEnv,
    words: [w('…Fine.', 0.9, 1.51)],
  },
  {
    id: 'white', speaker: 'bear', at: 8.58, gain: 1, envelope: whiteEnv,
    words: [w('I', 0.06, 0.16), w('wish', 0.16, 0.5), w('for', 0.58, 0.72), w('a', 0.72, 0.8), w('WHITE', 0.8, 1.12), w('Christmas!', 1.2, 1.95)],
  },
  {
    id: 'notme', speaker: 'bear', at: 11.45, gain: 1, envelope: notmeEnv,
    words: [w('Hey!', 0.07, 0.5), w('Not', 0.63, 0.83), w('ME!', 0.85, 1.39)],
  },
  {
    id: 'present', speaker: 'bear', at: 13.1, gain: 1, envelope: presentEnv,
    words: [w('I', 0.07, 0.17), w('wish', 0.17, 0.49), w('for', 0.53, 0.67), w('a', 0.67, 0.75), w('present!', 0.79, 1.38)],
  },
  {
    id: 'socks', speaker: 'bear', at: 15.75, gain: 1.6, envelope: socksEnv,
    words: [w('…Socks?', 0.35, 0.89)],
  },
  {
    id: 'forever', speaker: 'bear', at: 17.3, gain: 1.3, envelope: foreverEnv,
    words: [w('I', 0.12, 0.2), w('wish', 0.2, 0.44), w('I', 0.46, 0.54), w('could', 0.54, 0.78), w('keep', 0.9, 1.08), w('you', 1.14, 1.38), w('FOREVER!', 1.42, 2.36)],
  },
  {
    id: 'merry', speaker: 'fish', at: 20.3, gain: 1, envelope: merryEnv,
    words: [w('Merry', 0.1, 0.48), w('Christmas!', 0.5, 1.2)],
  },
];

export const lineById = (id: LineId): Line => LINES.find((l) => l.id === id)!;

/** Loop time of a line's first word start and last word end. */
export const spokenAt = (l: Line): { readonly start: number; readonly end: number } => ({
  start: l.at + l.words[0]!.start,
  end: l.at + l.words[l.words.length - 1]!.end,
});

/** Loop time the clip starts and ends (the groan and the sigh are part of it). */
export const clipAt = (l: Line): { readonly start: number; readonly end: number } => ({ start: l.at, end: l.at + l.envelope.length / 30 });

/** Every word of one speaker, in loop time (for lipsync.ts). */
export function speakerWords(speaker: Speaker): readonly SpeechWord[] {
  return LINES.filter((l) => l.speaker === speaker).flatMap((l) => l.words.map((x) => ({ text: x.text, start: l.at + x.start, end: l.at + x.end })));
}

/** One speaker's voice loudness per 30 fps frame over the whole loop (silence between their lines). */
export function speakerEnvelope(speaker: Speaker, loopSeconds: number): readonly number[] {
  const frames = Math.round(loopSeconds * 30);
  const out = new Array<number>(frames).fill(0);
  for (const l of LINES.filter((x) => x.speaker === speaker)) {
    const first = Math.round(l.at * 30);
    l.envelope.forEach((v, i) => {
      if (first + i < frames) out[first + i] = Math.max(out[first + i]!, v);
    });
  }
  return out;
}
