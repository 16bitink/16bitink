/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (the chosen take in voice-take.mp3, 22.0 s). The two longest
 * pauses were cut to 0.25 s with ffmpeg (2.040–2.198 s and 20.760–20.864 s of
 * the take, silence only), then atempo 1.1196 (pitch kept) so the last word
 * ends at 19.21 s, 0.29 s before the 19.5 s loop point.
 *
 * WORDS are times in voice.mp3 itself. The take's own alignment
 * (words-source.json) ran up to 0.3 s late from "into" on, so the edges were set
 * from the waveform: silencedetect at −40 dB and a 20 ms level envelope.
 *
 * The script ends mid-sentence ("But trust me,") and the loop's first line
 * ("This is NOT a snake.") finishes it.
 */
export const LOOP_S = 19.5;
export const TEMPO = 1.1196;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.12, end: 0.29 },
  { text: 'is', start: 0.34, end: 0.57 },
  { text: 'NOT', start: 0.76, end: 1.07 },
  { text: 'a', start: 1.12, end: 1.21 },
  { text: 'snake.', start: 1.27, end: 1.72 },
  { text: 'Look', start: 1.93, end: 2.15 },
  { text: 'again.', start: 2.22, end: 2.77 },
  { text: 'Those', start: 2.96, end: 3.14 },
  { text: 'eyes?', start: 3.18, end: 3.66 },
  { text: 'FAKE!', start: 3.86, end: 4.33 },
  { text: 'Those', start: 4.55, end: 4.68 },
  { text: 'scales?', start: 4.73, end: 5.27 },
  { text: 'Just', start: 5.46, end: 5.60 },
  { text: 'a', start: 5.62, end: 5.69 },
  { text: 'pattern.', start: 5.72, end: 6.12 },
  { text: "It's", start: 6.40, end: 6.52 },
  { text: 'a', start: 6.55, end: 6.62 },
  { text: 'CATERPILLAR!', start: 6.66, end: 7.35 },
  { text: 'When', start: 7.61, end: 7.72 },
  { text: 'something', start: 7.75, end: 8.02 },
  { text: 'scares', start: 8.06, end: 8.32 },
  { text: 'it,', start: 8.36, end: 8.50 },
  { text: 'it', start: 8.65, end: 8.74 },
  { text: 'hangs', start: 8.76, end: 9.02 },
  { text: 'on', start: 9.06, end: 9.17 },
  { text: 'by', start: 9.21, end: 9.33 },
  { text: 'its', start: 9.37, end: 9.51 },
  { text: 'back', start: 9.55, end: 9.68 },
  { text: 'legs,', start: 9.71, end: 10.15 },
  { text: 'flips', start: 10.28, end: 10.52 },
  { text: 'over,', start: 10.56, end: 10.88 },
  { text: 'and', start: 10.92, end: 11.07 },
  { text: 'puffs', start: 11.14, end: 11.33 },
  { text: 'up', start: 11.36, end: 11.46 },
  { text: 'its', start: 11.50, end: 11.60 },
  { text: 'front', start: 11.63, end: 11.81 },
  { text: 'end…', start: 11.84, end: 12.15 },
  { text: 'into', start: 12.35, end: 12.60 },
  { text: 'a', start: 12.62, end: 12.74 },
  { text: "snake's", start: 12.76, end: 13.36 },
  { text: 'head!', start: 13.42, end: 13.73 },
  { text: 'It', start: 13.93, end: 14.02 },
  { text: 'even', start: 14.04, end: 14.52 },
  { text: 'strikes!', start: 14.57, end: 15.10 },
  { text: 'With', start: 15.34, end: 15.46 },
  { text: 'no', start: 15.49, end: 15.62 },
  { text: 'fangs.', start: 15.65, end: 16.10 },
  { text: 'So', start: 16.38, end: 16.57 },
  { text: 'a', start: 16.60, end: 16.67 },
  { text: 'hungry', start: 16.72, end: 17.00 },
  { text: 'bird', start: 17.03, end: 17.24 },
  { text: 'might', start: 17.27, end: 17.53 },
  { text: 'think', start: 17.58, end: 17.75 },
  { text: 'twice…', start: 17.77, end: 18.30 },
  { text: 'But', start: 18.50, end: 18.64 },
  { text: 'trust', start: 18.67, end: 18.91 },
  { text: 'me,', start: 18.95, end: 19.21 },
];
