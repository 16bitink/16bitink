/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read, already sped up
 * (voice-take.mp3 is the raw take), so the last word ends about 0.3 s before
 * the 18 s loop point. WORDS are its words with start and end times in
 * voice.mp3 itself (ElevenLabs Scribe, 2026-12-01, flow
 * luwRbs5sgAnC94pnpbEI), written as the script spells them (caps and
 * punctuation for the captions; Scribe's "head first." is the script's one
 * word "HEADFIRST!"). Word edges are fixed from the waveform (silencedetect at
 * -40 dB): a word after a pause starts where the sound comes back, the word
 * before ends where the pause begins; the first word starts with the file's
 * sound, the last ends where it fades out (17.69 s).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…just be glad you're not a rabbit, because / this seagull swallowed a whole RABBIT!"
 */

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 18;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.02, end: 0.26 },
  { text: 'seagull', start: 0.36, end: 0.66 },
  { text: 'swallowed', start: 0.78, end: 1.04 },
  { text: 'a', start: 1.1, end: 1.16 },
  { text: 'whole', start: 1.24, end: 1.46 },
  { text: 'RABBIT!', start: 1.62, end: 2.057 },
  { text: 'On', start: 2.226, end: 2.36 },
  { text: 'Skomer', start: 2.48, end: 2.74 },
  { text: 'Island,', start: 2.86, end: 3.24 },
  { text: 'in', start: 3.3, end: 3.4 },
  { text: 'Wales,', start: 3.48, end: 3.85 },
  { text: 'the', start: 4.011, end: 4.14 },
  { text: 'biggest', start: 4.24, end: 4.54 },
  { text: 'gull', start: 4.62, end: 4.74 },
  { text: 'in', start: 4.78, end: 4.84 },
  { text: 'the', start: 4.88, end: 4.96 },
  { text: 'world', start: 5.06, end: 5.32 },
  { text: 'grabbed', start: 5.42, end: 5.74 },
  { text: 'a', start: 5.78, end: 5.82 },
  { text: 'rabbit…', start: 5.88, end: 6.185 },
  { text: 'tipped', start: 6.426, end: 6.68 },
  { text: 'its', start: 6.7, end: 6.8 },
  { text: 'head', start: 6.84, end: 7.02 },
  { text: 'back…', start: 7.06, end: 7.305 },
  { text: 'and', start: 7.545, end: 7.7 },
  { text: 'down', start: 7.82, end: 7.98 },
  { text: 'it', start: 8.02, end: 8.1 },
  { text: 'went,', start: 8.16, end: 8.394 },
  { text: 'HEADFIRST!', start: 8.584, end: 9.328 },
  { text: 'Weird?', start: 9.8, end: 10.084 },
  { text: 'Not', start: 10.353, end: 10.6 },
  { text: 'for', start: 10.64, end: 10.72 },
  { text: 'this', start: 10.76, end: 10.92 },
  { text: 'gull.', start: 10.98, end: 11.178 },
  { text: 'Great', start: 11.469, end: 11.68 },
  { text: 'black-backed', start: 11.76, end: 12.24 },
  { text: 'gulls', start: 12.36, end: 12.64 },
  { text: 'hunt', start: 12.68, end: 12.82 },
  { text: 'rabbits', start: 12.9, end: 13.22 },
  { text: 'there.', start: 13.28, end: 13.483 },
  { text: 'So', start: 13.649, end: 13.9 },
  { text: 'the', start: 13.96, end: 14.02 },
  { text: 'next', start: 14.06, end: 14.22 },
  { text: 'time', start: 14.28, end: 14.42 },
  { text: 'a', start: 14.46, end: 14.52 },
  { text: 'gull', start: 14.56, end: 14.72 },
  { text: 'stares', start: 14.88, end: 15.12 },
  { text: 'at', start: 15.16, end: 15.24 },
  { text: 'you…', start: 15.28, end: 15.45 },
  { text: 'just', start: 15.742, end: 15.9 },
  { text: 'be', start: 15.94, end: 16.02 },
  { text: 'glad', start: 16.059, end: 16.26 },
  { text: 'you\'re', start: 16.3, end: 16.379 },
  { text: 'not', start: 16.4, end: 16.52 },
  { text: 'a', start: 16.56, end: 16.62 },
  { text: 'rabbit,', start: 16.68, end: 17.0 },
  { text: 'because', start: 17.2, end: 17.69 },
];
