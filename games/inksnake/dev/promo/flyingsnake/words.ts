/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (the chosen take in voice-take.mp3, 19.2 s). Two edits with
 * ffmpeg: the 0.49 s pause after "FLYING!" cut to 0.25 s (4.05–4.29 s of the
 * take removed, silence only), then atempo 1.0633 (pitch kept) so the last
 * word ends at 17.72 s, 0.28 s before the 18 s loop point.
 *
 * WORDS are times in voice.mp3 itself, so TEMPO is 1. The take's own
 * alignment (returned with the generation) was shifted up to 0.3 s off the
 * waveform in places (the laugh, "ribbon…"), so every edge here was set from
 * the waveform: silencedetect at −40 dB and a 20 ms level envelope of the
 * final voice.mp3. The audio tags are dropped; "[laughs]" is a short "ha ha"
 * at 12.04–12.44 s with no caption of its own.
 *
 * The script ends mid-sentence ("…don't just watch the ground, because") and
 * the loop's first line ("This snake just jumped out of a TREE!") finishes it.
 */
export const TEMPO = 1;
/** The atempo applied to the take (for the record: the take's own times ÷ this, after the cut). */
export const ATEMPO = 1.0633;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.10, end: 0.21 },
  { text: 'snake', start: 0.40, end: 0.62 },
  { text: 'just', start: 0.68, end: 0.79 },
  { text: 'jumped', start: 0.86, end: 1.16 },
  { text: 'out', start: 1.16, end: 1.23 },
  { text: 'of', start: 1.27, end: 1.34 },
  { text: 'a', start: 1.36, end: 1.44 },
  { text: 'TREE!', start: 1.56, end: 1.93 },
  { text: 'And…', start: 2.20, end: 2.40 },
  { text: "it's", start: 2.68, end: 2.80 },
  { text: 'FLYING!', start: 3.06, end: 3.68 },
  { text: 'Paradise', start: 3.94, end: 4.32 },
  { text: 'tree', start: 4.48, end: 4.66 },
  { text: 'snakes', start: 4.74, end: 4.98 },
  { text: 'flatten', start: 5.14, end: 5.34 },
  { text: 'their', start: 5.40, end: 5.54 },
  { text: 'whole', start: 5.70, end: 5.92 },
  { text: 'body', start: 6.00, end: 6.32 },
  { text: 'into', start: 6.46, end: 6.64 },
  { text: 'a', start: 6.66, end: 6.92 },
  { text: 'ribbon…', start: 7.22, end: 7.52 },
  { text: 'and', start: 7.54, end: 7.62 },
  { text: 'glide,', start: 7.64, end: 7.90 },
  { text: 'swimming', start: 8.20, end: 8.52 },
  { text: 'through', start: 8.60, end: 8.68 },
  { text: 'the', start: 8.72, end: 8.80 },
  { text: 'air!', start: 8.84, end: 9.17 },
  { text: 'Over', start: 9.55, end: 9.78 },
  { text: 'thirty', start: 9.95, end: 10.22 },
  { text: 'feet,', start: 10.36, end: 10.58 },
  { text: "that's", start: 10.82, end: 11.00 },
  { text: 'ten', start: 11.08, end: 11.26 },
  { text: 'meters!', start: 11.30, end: 11.80 },
  { text: 'No', start: 12.52, end: 12.66 },
  { text: 'wings,', start: 12.76, end: 13.36 },
  { text: 'no', start: 13.52, end: 13.68 },
  { text: 'problem.', start: 13.76, end: 14.30 },
  { text: 'So', start: 14.60, end: 14.72 },
  { text: 'in', start: 14.76, end: 14.84 },
  { text: 'the', start: 14.88, end: 14.95 },
  { text: 'jungle…', start: 15.00, end: 15.48 },
  { text: "don't", start: 15.70, end: 15.86 },
  { text: 'just', start: 15.90, end: 16.08 },
  { text: 'watch', start: 16.12, end: 16.34 },
  { text: 'the', start: 16.36, end: 16.44 },
  { text: 'ground,', start: 16.50, end: 16.94 },
  { text: 'because', start: 17.12, end: 17.72 },
];
