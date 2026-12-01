/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (the chosen take in voice-take.mp3, 24.56 s), sped up with
 * ffmpeg's atempo (about 1.18×, pitch kept) so its last word ends about
 * 0.3 s before the 21 s loop point. WORDS are its words with start and end
 * times in voice.mp3 itself (ElevenLabs Scribe, eleven_scribe_v1, one run on
 * voice.mp3, 2026-12-01; no tags were echoed), so TEMPO is 1 here. Spelling,
 * capitals and punctuation follow the script. The first word's start and the
 * last word's end are set from the waveform (silencedetect at −50 dB: sound
 * from the file's start, and up to 20.70 s).
 *
 * The script ends mid-sentence ("…So, place your bets:") and the loop's
 * first line ("A COBRA… versus the real Rikki-Tikki-Tavi!") answers it.
 */
export const TEMPO = 1;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'A', start: 0.02, end: 0.08 },
  { text: 'COBRA…', start: 0.22, end: 0.7 },
  { text: 'versus', start: 1.08, end: 1.4 },
  { text: 'the', start: 1.44, end: 1.54 },
  { text: 'real', start: 1.7, end: 1.98 },
  { text: 'Rikki-Tikki-Tavi!', start: 2.1, end: 3.1 },
  { text: 'In', start: 3.34, end: 3.46 },
  { text: "Kipling's", start: 3.5, end: 3.92 },
  { text: 'Jungle', start: 3.98, end: 4.22 },
  { text: 'Book,', start: 4.28, end: 4.48 },
  { text: 'a', start: 4.68, end: 4.72 },
  { text: 'little', start: 4.76, end: 4.92 },
  { text: 'mongoose', start: 5.02, end: 5.4 },
  { text: 'takes', start: 5.46, end: 5.66 },
  { text: 'on', start: 5.72, end: 5.88 },
  { text: 'two', start: 5.94, end: 6.12 },
  { text: 'cobras.', start: 6.24, end: 6.7 },
  { text: 'Real', start: 6.9, end: 7.06 },
  { text: 'mongooses', start: 7.12, end: 7.6 },
  { text: 'really', start: 7.76, end: 8.039 },
  { text: 'do', start: 8.119, end: 8.26 },
  { text: 'fight', start: 8.38, end: 8.56 },
  { text: 'them,', start: 8.62, end: 8.74 },
  { text: 'dodging', start: 8.98, end: 9.26 },
  { text: 'strike', start: 9.42, end: 9.7 },
  { text: 'after', start: 9.78, end: 9.96 },
  { text: 'strike…', start: 10.1, end: 10.38 },
  { text: 'then', start: 10.58, end: 10.7 },
  { text: 'biting', start: 10.86, end: 11.1 },
  { text: 'the', start: 11.16, end: 11.24 },
  { text: 'HEAD!', start: 11.3, end: 11.6 },
  { text: 'Their', start: 11.84, end: 11.94 },
  { text: 'secret?', start: 12.04, end: 12.36 },
  { text: 'The', start: 12.6, end: 12.68 },
  { text: "cobra's", start: 12.74, end: 13.08 },
  { text: 'nerve', start: 13.14, end: 13.34 },
  { text: 'toxin', start: 13.42, end: 13.72 },
  { text: 'can', start: 13.76, end: 13.88 },
  { text: 'barely', start: 14.0, end: 14.3 },
  { text: 'lock', start: 14.34, end: 14.52 },
  { text: 'onto', start: 14.58, end: 14.74 },
  { text: 'their', start: 14.76, end: 14.86 },
  { text: 'muscles.', start: 14.92, end: 15.32 },
  { text: 'Resistant…', start: 15.46, end: 16.0 },
  { text: 'not', start: 16.219, end: 16.34 },
  { text: 'immune.', start: 16.379, end: 16.76 },
  { text: 'So', start: 17.5, end: 17.6 },
  { text: "it's", start: 17.66, end: 17.8 },
  { text: 'speed,', start: 17.86, end: 18.16 },
  { text: 'AND', start: 18.44, end: 18.64 },
  { text: 'a', start: 18.68, end: 18.72 },
  { text: 'little', start: 18.76, end: 18.92 },
  { text: 'cheating.', start: 19.0, end: 19.3 },
  { text: 'So,', start: 19.52, end: 19.76 },
  { text: 'place', start: 19.98, end: 20.18 },
  { text: 'your', start: 20.22, end: 20.28 },
  { text: 'bets:', start: 20.32, end: 20.66 },
];
