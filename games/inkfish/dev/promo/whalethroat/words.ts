/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation). voice-take.mp3 is the raw take (24.08 s);
 * voice.mp3 is it with its pauses tightened (23.54 s) and sped up 1.0605×
 * with atempo (pitch kept), so the last word ends about 0.3 s before the
 * 22.5 s loop point.
 *
 * WORDS are timed in voice.mp3 itself: ElevenLabs' own alignment of the take,
 * remapped through the cuts and the tempo (words-source.json; the audio tags
 * dropped), so TEMPO is 1 and no Scribe run was needed. Word edges at the
 * pauses are fixed from the waveform (silencedetect at -40 dB on voice.mp3):
 * the remapped alignment started a word after a pause up to 0.26 s late
 * ("But", "So"), so a word after a pause starts where the sound comes back
 * and the word before ends where the pause begins. "a person…" is set from a
 * finer pass at -30 dB (the alignment put "person…" inside the pause).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…pray it's / THIS mouth…".
 */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 22.5;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'THIS', start: 0.264, end: 0.302 },
  { text: 'mouth', start: 0.377, end: 0.603 },
  { text: 'could', start: 0.679, end: 0.754 },
  { text: 'fit', start: 0.830, end: 0.905 },
  { text: 'a', start: 0.981, end: 1.056 },
  { text: 'whole', start: 1.169, end: 1.282 },
  { text: 'crowd', start: 1.358, end: 1.660 },
  { text: 'of', start: 1.735, end: 1.810 },
  { text: 'people…', start: 1.999, end: 2.261 },
  { text: 'but', start: 2.549, end: 2.779 },
  { text: 'it', start: 2.854, end: 2.930 },
  { text: 'could', start: 3.081, end: 3.231 },
  { text: 'NEVER', start: 3.307, end: 3.609 },
  { text: 'swallow', start: 3.684, end: 4.061 },
  { text: 'you.', start: 4.137, end: 4.439 },
  { text: 'One', start: 4.710, end: 4.941 },
  { text: 'gulp', start: 5.017, end: 5.243 },
  { text: 'of', start: 5.281, end: 5.318 },
  { text: 'a', start: 5.356, end: 5.394 },
  { text: 'blue', start: 5.469, end: 5.620 },
  { text: 'whale', start: 5.696, end: 5.997 },
  { text: 'takes', start: 6.073, end: 6.224 },
  { text: 'in', start: 6.299, end: 6.374 },
  { text: 'about', start: 6.450, end: 6.612 },
  { text: 'eighty', start: 6.751, end: 7.091 },
  { text: 'tons', start: 7.129, end: 7.431 },
  { text: 'of', start: 7.506, end: 7.657 },
  { text: 'water', start: 7.770, end: 7.883 },
  { text: 'and', start: 7.959, end: 8.034 },
  { text: 'krill,', start: 8.109, end: 8.433 },
  { text: 'about', start: 8.679, end: 8.864 },
  { text: 'as', start: 8.939, end: 9.015 },
  { text: 'heavy', start: 9.090, end: 9.241 },
  { text: 'as', start: 9.279, end: 9.316 },
  { text: 'the', start: 9.392, end: 9.467 },
  { text: 'whale', start: 9.505, end: 9.618 },
  { text: 'itself!', start: 9.694, end: 10.186 },
  { text: 'But', start: 10.485, end: 10.897 },
  { text: 'the', start: 10.973, end: 11.048 },
  { text: 'throat', start: 11.161, end: 11.274 },
  { text: 'behind', start: 11.350, end: 11.576 },
  { text: 'it?', start: 11.651, end: 11.734 },
  { text: 'Tiny.', start: 12.027, end: 12.435 },
  { text: 'Made', start: 12.720, end: 12.964 },
  { text: 'for', start: 13.039, end: 13.190 },
  { text: 'krill', start: 13.266, end: 13.492 },
  { text: 'the', start: 13.567, end: 13.794 },
  { text: 'size', start: 13.907, end: 14.020 },
  { text: 'of', start: 14.095, end: 14.171 },
  { text: 'your', start: 14.284, end: 14.397 },
  { text: 'finger.', start: 14.586, end: 14.820 },
  { text: 'Only', start: 15.108, end: 15.556 },
  { text: 'ONE', start: 15.632, end: 15.783 },
  { text: 'whale', start: 15.858, end: 16.160 },
  { text: 'has', start: 16.235, end: 16.311 },
  { text: 'a', start: 16.348, end: 16.386 },
  { text: 'throat', start: 16.537, end: 16.688 },
  { text: 'big', start: 16.763, end: 16.839 },
  { text: 'enough', start: 16.876, end: 17.065 },
  { text: 'for', start: 17.103, end: 17.140 },
  { text: 'a', start: 17.291, end: 17.360 },
  { text: 'person…', start: 17.370, end: 17.724 },
  { text: 'the', start: 18.013, end: 18.181 },
  { text: 'sperm', start: 18.219, end: 18.483 },
  { text: 'whale!', start: 18.558, end: 18.856 },
  { text: 'So', start: 19.137, end: 19.433 },
  { text: 'if', start: 19.508, end: 19.583 },
  { text: 'you', start: 19.621, end: 19.659 },
  { text: 'ever', start: 19.734, end: 19.885 },
  { text: 'end', start: 19.961, end: 20.036 },
  { text: 'up', start: 20.112, end: 20.187 },
  { text: 'in', start: 20.225, end: 20.262 },
  { text: 'a', start: 20.300, end: 20.338 },
  { text: "whale's", start: 20.413, end: 20.715 },
  { text: 'mouth…', start: 20.904, end: 21.172 },
  { text: 'pray', start: 21.451, end: 21.747 },
  { text: "it's", start: 21.823, end: 22.200 },
];
