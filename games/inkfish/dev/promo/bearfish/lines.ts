import fishEnv from './voice/fish.json';
import smartEnv from './voice/smart.json';
import holyEnv from './voice/holy.json';
import mindEnv from './voice/mind.json';
import fishiesEnv from './voice/fishies.json';
import type { SpeechWord } from '../devstory/lipsync';

/**
 * The five voiced lines, cut with ffmpeg from the owner-approved takes into voice/<id>.mp3:
 *   fish     takes/fish-2.mp3 0–4.05 s (the golden fish, ElevenLabs "Álfwyn")
 *   smart    takes/bear-2.mp3 3.50–7.05, holy 7.58–10.42, mind 10.98–14.02, fishies 0–2.60 (the bear, "Pip Bumblebottom")
 * bear-2 was picked over bear-1: same reads, tighter pauses (the loop is 18 s).
 * Word times are clip-relative: ElevenLabs Scribe on all four takes, edges fixed with silencedetect -36 dB
 * (Scribe put "make" 0.25 s late and missed the long "Uhhh"). Envelopes: devstory/envelope.py per clip (30 fps).
 * `at` is where the clip starts in the loop; the fish's first word lands at 0.2 s, the bear's "fishies" ends the loop.
 */

export type LineId = 'fish' | 'smart' | 'holy' | 'mind' | 'fishies';
export type Speaker = 'fish' | 'bear';

export interface Line {
  readonly id: LineId;
  readonly speaker: Speaker;
  /** Loop time the clip starts. */
  readonly at: number;
  /** Clip-relative word times; `text` is also what the bubble shows. */
  readonly words: readonly SpeechWord[];
  readonly envelope: readonly number[];
  /** Voice gain in the mix (fishies was read softer: -27 LUFS against -21..-23). */
  readonly gain: number;
}

const w = (text: string, start: number, end: number): SpeechWord => ({ text, start, end });

export const LINES: readonly Line[] = [
  {
    id: 'fish', speaker: 'fish', at: 0.1, gain: 0.9, envelope: fishEnv,
    words: [w('Wait,', 0.1, 0.47), w('wait!', 0.52, 0.9), w("Don't", 0.99, 1.25), w('eat', 1.28, 1.55), w('me!', 1.63, 1.93),
      w("I'll", 2.33, 2.48), w('grant', 2.52, 2.76), w('you', 2.8, 2.93), w('THREE', 3.03, 3.36), w('wishes!', 3.42, 3.94)],
  },
  {
    id: 'smart', speaker: 'bear', at: 4.2, gain: 1.15, envelope: smartEnv,
    words: [w('Uhhh…', 0.1, 1.26), w('make', 1.5, 1.92), w('me', 1.98, 2.36), w('smart!', 2.45, 3.17)],
  },
  {
    id: 'holy', speaker: 'bear', at: 8.3, gain: 1, envelope: holyEnv,
    words: [w('Holy', 0.11, 0.7), w('SALMON…', 0.8, 1.42), w("I'm", 1.8, 2.02), w('SMART!', 2.1, 2.75)],
  },
  {
    id: 'mind', speaker: 'bear', at: 11.7, gain: 1, envelope: mindEnv,
    words: [w('A', 0.07, 0.2), w('salmon?!', 0.3, 0.81), w('I', 1.23, 1.34), w('must', 1.36, 1.52), w('be', 1.55, 1.66),
      w('losing', 1.7, 1.98), w('my', 2.02, 2.14), w('MIND!', 2.2, 2.73)],
  },
  {
    id: 'fishies', speaker: 'bear', at: 15.3, gain: 1.9, envelope: fishiesEnv,
    words: [w('Fishies,', 0.2, 0.82), w('fishies,', 0.92, 1.44), w('fishies…', 1.56, 2.4)],
  },
];

export const lineById = (id: LineId): Line => LINES.find((l) => l.id === id)!;

/** Loop time of a line's first word start and last word end. */
export const spokenAt = (l: Line): { readonly start: number; readonly end: number } => ({
  start: l.at + l.words[0]!.start,
  end: l.at + l.words[l.words.length - 1]!.end,
});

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
