/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (the chosen take in voice-take.mp3), sped up with ffmpeg's
 * atempo (pitch kept) so its last word ends about 0.3 s before the 19.5 s
 * loop point. WORDS are its words with start and end times in voice.mp3
 * itself (ElevenLabs Scribe, eleven_scribe_v1, one run on voice.mp3,
 * 2026-12-01; no tags were echoed), so TEMPO is 1 here. Spelling, capitals
 * and punctuation follow the script, except the first word, capitalised
 * ("The") because it opens the hook on screen. The first word's start and
 * the last word's end are set from the waveform (silencedetect at −50 dB:
 * sound from the file's start, and up to 19.18 s).
 *
 * The script ends mid-sentence ("…Because Uganda really has") and the
 * loop's first line ("the REAL Timon and Pumbaa!") finishes it.
 */
export const TEMPO = 1;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'The', start: 0.02, end: 0.16 },
  { text: 'REAL', start: 0.36, end: 0.64 },
  { text: 'Timon', start: 0.72, end: 1.0 },
  { text: 'and', start: 1.04, end: 1.12 },
  { text: 'Pumbaa!', start: 1.18, end: 1.62 },
  { text: 'Timon', start: 2.08, end: 2.4 },
  { text: 'was', start: 2.46, end: 2.56 },
  { text: 'a', start: 2.6, end: 2.64 },
  { text: 'meerkat…', start: 2.78, end: 3.28 },
  { text: 'and', start: 3.6, end: 3.68 },
  { text: 'his', start: 3.7, end: 3.84 },
  { text: 'cousins,', start: 3.9, end: 4.38 },
  { text: 'banded', start: 4.56, end: 4.84 },
  { text: 'MONGOOSES,', start: 4.92, end: 5.5 },
  { text: 'live', start: 5.64, end: 5.74 },
  { text: 'in', start: 5.78, end: 5.84 },
  { text: 'Uganda.', start: 5.9, end: 6.34 },
  { text: 'Warthogs', start: 6.86, end: 7.34 },
  { text: 'walk', start: 7.42, end: 7.6 },
  { text: 'right', start: 7.78, end: 7.94 },
  { text: 'up', start: 8.0, end: 8.08 },
  { text: 'to', start: 8.14, end: 8.22 },
  { text: 'them…', start: 8.26, end: 8.44 },
  { text: 'and', start: 8.66, end: 8.78 },
  { text: 'flop', start: 8.94, end: 9.16 },
  { text: 'DOWN!', start: 9.26, end: 9.64 },
  { text: 'Then', start: 10.42, end: 10.52 },
  { text: 'the', start: 10.56, end: 10.62 },
  { text: 'mongooses', start: 10.7, end: 11.18 },
  { text: 'climb', start: 11.28, end: 11.58 },
  { text: 'on', start: 11.64, end: 11.8 },
  { text: 'and', start: 11.88, end: 11.96 },
  { text: 'pick', start: 12.06, end: 12.22 },
  { text: 'off', start: 12.28, end: 12.42 },
  { text: 'the', start: 12.46, end: 12.52 },
  { text: 'ticks.', start: 12.58, end: 12.9 },
  { text: 'He', start: 13.3, end: 13.42 },
  { text: 'gets', start: 13.46, end: 13.58 },
  { text: 'a', start: 13.62, end: 13.68 },
  { text: 'spa', start: 13.76, end: 13.94 },
  { text: 'day.', start: 14.0, end: 14.18 },
  { text: 'They', start: 14.6, end: 14.82 },
  { text: 'get', start: 14.88, end: 14.98 },
  { text: 'a', start: 15.02, end: 15.08 },
  { text: 'snack.', start: 15.14, end: 15.48 },
  { text: 'Hakuna', start: 15.84, end: 16.219 },
  { text: 'matata,', start: 16.26, end: 16.7 },
  { text: 'right?', start: 16.82, end: 16.98 },
  { text: 'Because', start: 17.38, end: 17.68 },
  { text: 'Uganda', start: 17.76, end: 18.24 },
  { text: 'really', start: 18.42, end: 18.7 },
  { text: 'has', start: 18.76, end: 19.18 },
];
