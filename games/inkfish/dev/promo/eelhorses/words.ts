/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation), chosen take voice-take.mp3, sped up with
 * ffmpeg's atempo (pitch kept) so its last word ends 0.3 s before the 22.5 s
 * loop point. TEMPO is the take's length over the sped-up file's (26.56 s /
 * 22.22 s), an estimate. WORDS are its words with start and end times in
 * voice.mp3 itself (ElevenLabs Scribe, run on the sped-up file, 2026-12-01),
 * punctuated and capitalised as scripted, numbers written as said ("two
 * hundred" split in two); the first word starts where the sound does and the
 * last ends where it stops (silencedetect at -40 dB: no silence before 0.04 s
 * or after 22.2 s).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…so yes, it really was / thirty horses and mules versus a pool of electric EELS."
 */
export const TEMPO = 1.195;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 22.5;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'Thirty', start: 0.04, end: 0.3 },
  { text: 'horses', start: 0.4, end: 0.74 },
  { text: 'and', start: 0.76, end: 0.86 },
  { text: 'mules…', start: 0.92, end: 1.34 },
  { text: 'versus', start: 1.7, end: 1.94 },
  { text: 'a', start: 2.0, end: 2.08 },
  { text: 'pool', start: 2.14, end: 2.42 },
  { text: 'of', start: 2.46, end: 2.54 },
  { text: 'electric', start: 2.58, end: 3.04 },
  { text: 'EELS.', start: 3.18, end: 3.62 },
  { text: 'In', start: 3.94, end: 4.019 },
  { text: '1800,', start: 4.08, end: 4.82 },
  { text: 'the', start: 5.16, end: 5.2 },
  { text: 'explorer', start: 5.24, end: 5.64 },
  { text: 'Alexander', start: 5.76, end: 6.2 },
  { text: 'von', start: 6.26, end: 6.4 },
  { text: 'Humboldt', start: 6.48, end: 6.86 },
  { text: 'watched', start: 6.96, end: 7.22 },
  { text: 'fishermen', start: 7.34, end: 7.68 },
  { text: 'drive', start: 7.78, end: 8.08 },
  { text: 'them', start: 8.1, end: 8.22 },
  { text: 'into', start: 8.28, end: 8.42 },
  { text: 'the', start: 8.44, end: 8.54 },
  { text: "eels'", start: 8.58, end: 8.82 },
  { text: 'muddy', start: 8.92, end: 9.08 },
  { text: 'pool.', start: 9.2, end: 9.5 },
  { text: 'The', start: 9.7, end: 9.8 },
  { text: 'eels', start: 9.86, end: 10.06 },
  { text: "didn't", start: 10.1, end: 10.36 },
  { text: 'flee…', start: 10.46, end: 10.72 },
  { text: 'they', start: 11.04, end: 11.14 },
  { text: 'ATTACKED,', start: 11.18, end: 11.68 },
  { text: 'shocking', start: 11.92, end: 12.28 },
  { text: 'again', start: 12.36, end: 12.66 },
  { text: 'and', start: 12.68, end: 12.74 },
  { text: 'again!', start: 12.8, end: 13.2 },
  { text: 'Two', start: 13.42, end: 13.52 },
  { text: 'horses', start: 13.6, end: 13.96 },
  { text: 'drowned.', start: 14.06, end: 14.48 },
  { text: 'For', start: 14.66, end: 14.74 },
  { text: 'two', start: 14.82, end: 15.0 },
  { text: 'hundred', start: 15.02, end: 15.22 },
  { text: 'years,', start: 15.3, end: 15.62 },
  { text: 'it', start: 15.8, end: 15.9 },
  { text: 'sounded', start: 15.96, end: 16.2 },
  { text: 'like', start: 16.239, end: 16.32 },
  { text: 'a', start: 16.379, end: 16.42 },
  { text: 'tall', start: 16.48, end: 16.68 },
  { text: 'tale.', start: 16.74, end: 17.04 },
  { text: 'Then', start: 17.34, end: 17.46 },
  { text: 'a', start: 17.5, end: 17.58 },
  { text: 'scientist', start: 17.64, end: 18.1 },
  { text: 'filmed', start: 18.18, end: 18.32 },
  { text: 'the', start: 18.34, end: 18.4 },
  { text: 'eels', start: 18.44, end: 18.64 },
  { text: 'LEAPING', start: 18.8, end: 19.08 },
  { text: 'out', start: 19.12, end: 19.2 },
  { text: 'of', start: 19.22, end: 19.28 },
  { text: 'the', start: 19.3, end: 19.36 },
  { text: 'water', start: 19.44, end: 19.66 },
  { text: 'to', start: 19.7, end: 19.82 },
  { text: 'shock!', start: 19.88, end: 20.2 },
  { text: 'So', start: 20.52, end: 20.72 },
  { text: 'yes,', start: 20.82, end: 21.14 },
  { text: 'it', start: 21.34, end: 21.46 },
  { text: 'really', start: 21.54, end: 21.76 },
  { text: 'was', start: 21.82, end: 22.2 },
];
