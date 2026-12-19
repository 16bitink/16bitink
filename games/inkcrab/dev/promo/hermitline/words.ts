/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark - Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read ([excited], [tense],
 * [happy], [laughs], [playful]; "BIG", "LINE" and "HOURS" in caps). The
 * take (voice-take.mp3) had four long pauses cut down to ~0.25 s (the
 * silences at 5.43-5.81, 6.64-6.80, 8.70-8.98 and 18.55-18.70 s; only
 * silence removed) and was sped up by TEMPO (pitch kept) with ffmpeg's
 * atempo. WORDS are the ElevenLabs alignment (words-source.json) with the
 * audio tags left out, word edges clamped to the take's silences, then
 * remapped through the cuts and the tempo: times are in voice.mp3, which
 * starts with the loop. The [laughs] after "home!" is voiced but has no word.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "...So watch closely, because / A BIG new shell just turned up..."
 */
export const TEMPO = 1.124;
export const LOOP_S = 18;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'A', start: 0.292, end: 0.33 },
  { text: 'BIG', start: 0.33, end: 0.5 },
  { text: 'new', start: 0.5, end: 0.64 },
  { text: 'shell', start: 0.712, end: 0.925 },
  { text: 'just', start: 0.996, end: 1.139 },
  { text: 'turned', start: 1.246, end: 1.352 },
  { text: 'up…', start: 1.423, end: 1.595 },
  { text: 'and', start: 1.84, end: 1.99 },
  { text: 'the', start: 2.064, end: 2.1 },
  { text: 'hermit', start: 2.135, end: 2.42 },
  { text: 'crabs', start: 2.456, end: 2.705 },
  { text: 'form', start: 2.776, end: 2.918 },
  { text: 'a', start: 2.989, end: 3.06 },
  { text: 'LINE.', start: 3.132, end: 3.521 },
  { text: 'Biggest', start: 3.76, end: 4.057 },
  { text: 'to', start: 4.093, end: 4.128 },
  { text: 'smallest!', start: 4.199, end: 4.723 },
  { text: 'They', start: 4.945, end: 5.074 },
  { text: 'wait…', start: 5.252, end: 5.498 },
  { text: 'sometimes', start: 5.735, end: 6.43 },
  { text: 'for', start: 6.62, end: 6.72 },
  { text: 'HOURS.', start: 6.72, end: 7.19 },
  { text: 'The', start: 7.41, end: 7.598 },
  { text: 'moment', start: 7.74, end: 7.883 },
  { text: 'the', start: 7.918, end: 7.954 },
  { text: 'right', start: 8.06, end: 8.167 },
  { text: 'crab', start: 8.203, end: 8.381 },
  { text: 'moves', start: 8.488, end: 8.594 },
  { text: 'in,', start: 8.665, end: 8.834 },
  { text: 'everyone', start: 9.05, end: 9.377 },
  { text: 'swaps', start: 9.448, end: 9.733 },
  { text: 'up!', start: 9.804, end: 9.961 },
  { text: 'One', start: 10.25, end: 10.445 },
  { text: 'shell…', start: 10.516, end: 10.82 },
  { text: 'and', start: 10.979, end: 11.014 },
  { text: 'the', start: 11.085, end: 11.228 },
  { text: 'whole', start: 11.299, end: 11.512 },
  { text: 'line', start: 11.619, end: 11.726 },
  { text: 'gets', start: 11.797, end: 11.94 },
  { text: 'a', start: 11.987, end: 12.035 },
  { text: 'new', start: 12.082, end: 12.153 },
  { text: 'home!', start: 12.224, end: 12.526 },
  { text: 'Honestly,', start: 13.577, end: 14.004 },
  { text: 'better', start: 14.11, end: 14.217 },
  { text: 'than', start: 14.324, end: 14.431 },
  { text: 'any', start: 14.537, end: 14.644 },
  { text: 'queue', start: 14.715, end: 14.858 },
  { text: "I've", start: 15.0, end: 15.142 },
  { text: 'ever', start: 15.249, end: 15.356 },
  { text: 'been', start: 15.427, end: 15.498 },
  { text: 'in.', start: 15.569, end: 15.71 },
  { text: 'So', start: 15.93, end: 16.148 },
  { text: 'watch', start: 16.254, end: 16.361 },
  { text: 'closely,', start: 16.432, end: 16.989 },
  { text: 'because', start: 17.358, end: 17.7 },
];
