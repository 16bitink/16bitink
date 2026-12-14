/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation). voice-take.mp3 is the raw take (25.12 s);
 * voice.mp3 is it with five pauses tightened (to 24.645 s) and sped
 * up 1.1101× with atempo (pitch kept), so the last word ends about 0.3 s
 * before the 22.5 s loop point.
 *
 * WORDS are timed in voice.mp3 itself: ElevenLabs' own character alignment
 * for the take, remapped through the pause cuts and the tempo
 * (words-source.json), with the audio tags dropped. So TEMPO is 1. No Scribe
 * run.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…Biggest animal on Earth… and it was up against / FOURTEEN orcas!"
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
  { text: 'FOURTEEN', start: 0.216, end: 0.793 },
  { text: 'orcas!', start: 1.009, end: 1.758 },
  { text: 'Against', start: 2.026, end: 2.315 },
  { text: 'the', start: 2.387, end: 2.603 },
  { text: 'biggest', start: 2.675, end: 2.963 },
  { text: 'animal', start: 3.035, end: 3.252 },
  { text: 'that', start: 3.324, end: 3.540 },
  { text: 'ever', start: 3.612, end: 3.828 },
  { text: 'lived.', start: 3.900, end: 4.417 },
  { text: 'Off', start: 4.728, end: 4.772 },
  { text: 'Bremer', start: 4.844, end: 5.060 },
  { text: 'Bay,', start: 5.132, end: 5.492 },
  { text: 'Australia,', start: 5.709, end: 5.997 },
  { text: 'in', start: 6.069, end: 6.141 },
  { text: '2019,', start: 6.213, end: 7.150 },
  { text: 'a', start: 7.222, end: 7.294 },
  { text: 'pack', start: 7.402, end: 7.510 },
  { text: 'of', start: 7.582, end: 7.654 },
  { text: 'killer', start: 7.726, end: 7.943 },
  { text: 'whales', start: 8.015, end: 8.303 },
  { text: 'chased', start: 8.375, end: 8.663 },
  { text: 'down', start: 8.771, end: 8.879 },
  { text: 'an', start: 8.915, end: 8.951 },
  { text: 'adult', start: 9.132, end: 9.312 },
  { text: 'blue', start: 9.384, end: 9.600 },
  { text: 'whale…', start: 9.672, end: 10.174 },
  { text: 'the', start: 10.246, end: 10.391 },
  { text: 'first', start: 10.535, end: 10.679 },
  { text: 'kill', start: 10.751, end: 10.967 },
  { text: 'scientists', start: 11.039, end: 11.472 },
  { text: 'had', start: 11.544, end: 11.760 },
  { text: 'EVER', start: 11.904, end: 12.048 },
  { text: 'confirmed!', start: 12.336, end: 12.913 },
  { text: 'One', start: 13.633, end: 13.705 },
  { text: 'orca', start: 13.778, end: 14.066 },
  { text: 'swam', start: 14.138, end: 14.498 },
  { text: 'right', start: 14.570, end: 14.714 },
  { text: 'into', start: 14.822, end: 14.931 },
  { text: 'its', start: 15.003, end: 15.075 },
  { text: 'mouth,', start: 15.147, end: 15.579 },
  { text: 'presumably', start: 15.687, end: 16.084 },
  { text: 'for', start: 16.156, end: 16.228 },
  { text: 'the', start: 16.264, end: 16.300 },
  { text: 'tongue.', start: 16.372, end: 16.948 },
  { text: 'Then', start: 17.020, end: 17.165 },
  { text: 'about', start: 17.237, end: 17.525 },
  { text: 'FIFTY', start: 17.669, end: 17.957 },
  { text: 'orcas', start: 18.029, end: 18.390 },
  { text: 'came', start: 18.498, end: 18.606 },
  { text: 'to', start: 18.678, end: 18.750 },
  { text: 'dinner!', start: 18.846, end: 19.347 },
  { text: 'Biggest', start: 19.491, end: 19.779 },
  { text: 'animal', start: 19.851, end: 20.139 },
  { text: 'on', start: 20.212, end: 20.284 },
  { text: 'Earth…', start: 20.356, end: 20.975 },
  { text: 'and', start: 21.047, end: 21.119 },
  { text: 'it', start: 21.155, end: 21.191 },
  { text: 'was', start: 21.263, end: 21.335 },
  { text: 'up', start: 21.407, end: 21.479 },
  { text: 'against', start: 21.732, end: 22.200 },
];
