/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation). voice-take.mp3 is the raw take (24.24 s);
 * voice.mp3 is it sped up about 1.09× with atempo (pitch kept), so the last
 * word ends about 0.3 s before the 22.5 s loop point.
 *
 * WORDS are timed in voice.mp3 itself (ElevenLabs Scribe on voice.mp3,
 * 2026-12-01, flow cbETkfHfPpbgHElfMS1Y), so TEMPO is 1. Written as the
 * captions show them: the script's words, with "62" and "10" as digits (the
 * only numbers written on screen). Scribe heard the last word as "carries";
 * the script says "carried". Word edges are fixed from the waveform
 * (silencedetect at -40 dB): a word after a pause starts where the sound comes
 * back, the word before ends where the pause begins; the first word starts
 * where the sound does (0.05 s), the last ends where it fades out (22.17 s).
 * The chuckle before "Sixty-one" (7.43–7.67 s) is not a word.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…Meanwhile, this puffin carried / 62 fish, in ONE beak!"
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
  { text: '62', start: 0.05, end: 0.94 },
  { text: 'fish,', start: 1.08, end: 1.4 },
  { text: 'in', start: 1.64, end: 1.76 },
  { text: 'ONE', start: 1.98, end: 2.14 },
  { text: 'beak!', start: 2.28, end: 2.6 },
  { text: 'A', start: 2.923, end: 3.0 },
  { text: 'puffin', start: 3.1, end: 3.44 },
  { text: 'usually', start: 3.52, end: 3.8 },
  { text: 'carries', start: 3.86, end: 4.1 },
  { text: 'about', start: 4.14, end: 4.36 },
  { text: '10.', start: 4.44, end: 4.818 },
  { text: 'But', start: 5.104, end: 5.22 },
  { text: 'the', start: 5.26, end: 5.34 },
  { text: 'British', start: 5.44, end: 5.74 },
  { text: 'record', start: 5.8, end: 6.06 },
  { text: 'is', start: 6.14, end: 6.26 },
  { text: '62!', start: 6.34, end: 7.181 },
  { text: 'Sixty-one', start: 7.825, end: 8.46 },
  { text: 'sand', start: 8.56, end: 8.78 },
  { text: 'eels…', start: 8.8, end: 9.189 },
  { text: 'and', start: 9.372, end: 9.6 },
  { text: 'one', start: 9.68, end: 9.8 },
  { text: 'rockling,', start: 9.88, end: 10.26 },
  { text: 'for', start: 10.32, end: 10.42 },
  { text: 'variety.', start: 10.46, end: 10.91 },
  { text: 'It', start: 11.261, end: 11.42 },
  { text: 'pins', start: 11.48, end: 11.8 },
  { text: 'each', start: 11.84, end: 12.08 },
  { text: 'fish', start: 12.14, end: 12.32 },
  { text: 'with', start: 12.36, end: 12.42 },
  { text: 'its', start: 12.46, end: 12.62 },
  { text: 'tongue', start: 12.68, end: 12.92 },
  { text: 'against', start: 12.98, end: 13.24 },
  { text: 'tiny', start: 13.3, end: 13.62 },
  { text: 'SPINES', start: 13.74, end: 14.1 },
  { text: 'in', start: 14.14, end: 14.2 },
  { text: 'its', start: 14.22, end: 14.36 },
  { text: 'mouth,', start: 14.42, end: 14.615 },
  { text: 'then', start: 14.77, end: 15.1 },
  { text: 'catches', start: 15.18, end: 15.5 },
  { text: 'the', start: 15.52, end: 15.58 },
  { text: 'next', start: 15.64, end: 15.84 },
  { text: 'one…', start: 15.92, end: 16.054 },
  { text: 'without', start: 16.248, end: 16.68 },
  { text: 'dropping', start: 16.74, end: 17.06 },
  { text: 'the', start: 17.1, end: 17.18 },
  { text: 'rest!', start: 17.24, end: 17.6 },
  { text: 'And', start: 17.929, end: 18.14 },
  { text: 'you', start: 18.22, end: 18.32 },
  { text: 'can\'t', start: 18.36, end: 18.56 },
  { text: 'carry', start: 18.6, end: 18.78 },
  { text: 'four', start: 18.92, end: 19.06 },
  { text: 'drinks', start: 19.12, end: 19.34 },
  { text: 'without', start: 19.38, end: 19.56 },
  { text: 'a', start: 19.6, end: 19.66 },
  { text: 'tray.', start: 19.74, end: 20.083 },
  { text: 'Meanwhile,', start: 20.447, end: 20.96 },
  { text: 'this', start: 21.22, end: 21.38 },
  { text: 'puffin', start: 21.42, end: 21.7 },
  { text: 'carried', start: 21.8, end: 22.17 },
];
