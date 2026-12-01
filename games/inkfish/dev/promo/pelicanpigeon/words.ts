/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation), voice-take.mp3, sped up with ffmpeg's atempo
 * (pitch kept) so the last word ends about 0.3 s before the 21 s loop point.
 * WORDS are its words with start and end times in voice.mp3 itself
 * (ElevenLabs Scribe on the sped-up file, 2026-12-01, flow
 * TlqOh5mt1xzR70jw047v), so TEMPO is 1. Written as the script spells them
 * (caps and punctuation for the captions; Scribe heard "20" and "gulp").
 * Word edges are fixed from the waveform (silencedetect at -40 dB): a word
 * after a pause starts where the sound comes back, the word before ends
 * where the pause begins; the first word starts where the sound does, the
 * last ends where it fades out.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…watch out, because / a pelican swallowed a PIGEON…"
 */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 21;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'A', start: 0.0, end: 0.123 },
  { text: 'pelican', start: 0.229, end: 0.7 },
  { text: 'swallowed', start: 0.82, end: 1.19 },
  { text: 'a', start: 1.24, end: 1.3 },
  { text: 'PIGEON…', start: 1.316, end: 1.812 },
  { text: 'in', start: 2.032, end: 2.1 },
  { text: 'the', start: 2.14, end: 2.2 },
  { text: 'middle', start: 2.28, end: 2.46 },
  { text: 'of', start: 2.5, end: 2.6 },
  { text: 'London!', start: 2.68, end: 3.138 },
  { text: 'St', start: 3.294, end: 3.5 },
  { text: 'James\'s', start: 3.6, end: 3.92 },
  { text: 'Park,', start: 3.96, end: 4.224 },
  { text: '2006.', start: 4.406, end: 5.16 },
  { text: 'A', start: 5.28, end: 5.32 },
  { text: 'photographer', start: 5.36, end: 5.88 },
  { text: 'watched', start: 5.96, end: 6.22 },
  { text: 'a', start: 6.28, end: 6.36 },
  { text: 'great', start: 6.42, end: 6.68 },
  { text: 'white', start: 6.74, end: 6.92 },
  { text: 'pelican', start: 6.96, end: 7.32 },
  { text: 'grab', start: 7.46, end: 7.72 },
  { text: 'a', start: 7.76, end: 7.82 },
  { text: 'pigeon…', start: 7.88, end: 8.287 },
  { text: 'and', start: 8.543, end: 8.7 },
  { text: 'just', start: 8.76, end: 8.98 },
  { text: 'hold', start: 9.06, end: 9.24 },
  { text: 'it', start: 9.28, end: 9.34 },
  { text: 'in', start: 9.38, end: 9.44 },
  { text: 'its', start: 9.46, end: 9.62 },
  { text: 'pouch,', start: 9.68, end: 10.0 },
  { text: 'for', start: 10.24, end: 10.32 },
  { text: 'over', start: 10.38, end: 10.56 },
  { text: 'TWENTY', start: 10.62, end: 11.02 },
  { text: 'minutes.', start: 11.14, end: 11.573 },
  { text: 'Then', start: 11.84, end: 12.1 },
  { text: 'it', start: 12.32, end: 12.44 },
  { text: 'tipped', start: 12.5, end: 12.7 },
  { text: 'its', start: 12.72, end: 12.84 },
  { text: 'head', start: 12.88, end: 13.04 },
  { text: 'back…', start: 13.08, end: 13.351 },
  { text: 'GULP!', start: 13.616, end: 14.197 },
  { text: 'Gone.', start: 14.374, end: 14.838 },
  { text: 'Experts', start: 15.136, end: 15.54 },
  { text: 'said', start: 15.6, end: 15.78 },
  { text: 'it', start: 15.88, end: 15.96 },
  { text: 'was', start: 16.0, end: 16.2 },
  { text: 'almost', start: 16.28, end: 16.6 },
  { text: 'unheard', start: 16.66, end: 17.12 },
  { text: 'of.', start: 17.2, end: 17.362 },
  { text: 'So', start: 17.523, end: 17.78 },
  { text: 'if', start: 17.88, end: 17.96 },
  { text: 'you', start: 17.98, end: 18.08 },
  { text: 'feed', start: 18.14, end: 18.28 },
  { text: 'the', start: 18.3, end: 18.38 },
  { text: 'birds', start: 18.42, end: 18.62 },
  { text: 'in', start: 18.64, end: 18.72 },
  { text: 'London…', start: 18.76, end: 19.153 },
  { text: 'watch', start: 19.456, end: 19.72 },
  { text: 'out,', start: 19.8, end: 20.011 },
  { text: 'because', start: 20.148, end: 20.66 },
];
