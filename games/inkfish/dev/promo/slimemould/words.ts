/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (voice-take.mp3), sped up with ffmpeg's atempo (pitch kept) so
 * its last word ends about 0.3 s before the 21 s loop point. WORDS are its
 * words with start and end times in voice.mp3 itself, i.e. already in loop
 * seconds (ElevenLabs Scribe on voice.mp3, one run, 2026-12-01; no audio tags
 * were echoed). Spelling, capitals and punctuation follow the script, except
 * "thirty-six", captioned as "36" (Scribe heard it the same way). The voice
 * has no lead-in silence, so "This" starts on the loop; "yet" ends where
 * silencedetect (-38 dB) finds the take's tail.
 *
 * The script ends mid-sentence ("…And yet,") and the loop's first line finishes it.
 */

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 21;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.04, end: 0.32 },
  { text: 'blob', start: 0.38, end: 0.7 },
  { text: 'redrew', start: 0.8, end: 1.12 },
  { text: "Tokyo's", start: 1.18, end: 1.64 },
  { text: 'TRAIN', start: 1.7, end: 1.98 },
  { text: 'map!', start: 2.04, end: 2.31 },
  { text: "It's", start: 2.8, end: 2.92 },
  { text: 'a', start: 2.96, end: 3.06 },
  { text: 'slime', start: 3.16, end: 3.46 },
  { text: 'mould.', start: 3.52, end: 3.75 },
  { text: 'One', start: 4.2, end: 4.38 },
  { text: 'giant', start: 4.56, end: 4.88 },
  { text: 'cell.', start: 5.0, end: 5.29 },
  { text: 'No', start: 5.6, end: 5.7 },
  { text: 'brain.', start: 5.78, end: 6.11 },
  { text: 'Scientists', start: 6.6, end: 7.02 },
  { text: 'put', start: 7.08, end: 7.26 },
  { text: 'oat', start: 7.32, end: 7.46 },
  { text: 'flakes', start: 7.56, end: 7.82 },
  { text: 'where', start: 7.84, end: 8.0 },
  { text: '36', start: 8.1, end: 8.58 },
  { text: 'towns', start: 8.64, end: 8.88 },
  { text: 'around', start: 8.92, end: 9.12 },
  { text: 'Tokyo', start: 9.18, end: 9.56 },
  { text: 'are…', start: 9.64, end: 9.81 },
  { text: 'and', start: 10.1, end: 10.18 },
  { text: 'in', start: 10.22, end: 10.28 },
  { text: 'about', start: 10.34, end: 10.54 },
  { text: 'a', start: 10.58, end: 10.74 },
  { text: 'DAY,', start: 10.8, end: 11.14 },
  { text: 'it', start: 11.32, end: 11.4 },
  { text: 'grew', start: 11.46, end: 11.68 },
  { text: 'tubes', start: 11.76, end: 12.14 },
  { text: 'linking', start: 12.26, end: 12.5 },
  { text: 'them', start: 12.52, end: 12.7 },
  { text: 'all!', start: 12.8, end: 13.1 },
  { text: 'Its', start: 13.48, end: 13.64 },
  { text: 'network', start: 13.7, end: 13.98 },
  { text: 'came', start: 14.06, end: 14.22 },
  { text: 'out', start: 14.26, end: 14.38 },
  { text: 'about', start: 14.46, end: 14.76 },
  { text: 'as', start: 14.82, end: 14.9 },
  { text: 'efficient', start: 14.92, end: 15.3 },
  { text: 'as', start: 15.36, end: 15.46 },
  { text: 'the', start: 15.5, end: 15.6 },
  { text: 'REAL', start: 15.74, end: 15.98 },
  { text: 'railway.', start: 16.06, end: 16.48 },
  { text: 'No', start: 17.14, end: 17.26 },
  { text: 'brain.', start: 17.34, end: 17.66 },
  { text: 'No', start: 17.98, end: 18.08 },
  { text: 'plan.', start: 18.16, end: 18.46 },
  { text: 'No', start: 18.82, end: 18.94 },
  { text: 'coffee.', start: 19.02, end: 19.36 },
  { text: 'And', start: 19.78, end: 19.96 },
  { text: 'yet,', start: 20.1, end: 20.41 },
];

/** The take was sped up by about this much: voice-take.mp3 runs 22.40 s, voice.mp3 20.71 s. */
export const TEMPO = 1.08;
