/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation), voiced 2026-12-12 (raw take: voice-take.mp3).
 * Five pauses were tightened and the take sped up 1.098× (pitch kept), to end
 * about 0.3 s before the 21 s loop point. WORDS are timed IN voice.mp3 already
 * (TEMPO = 1): ElevenLabs' own character alignment of the take, remapped
 * through the cuts and the tempo, its audio tags dropped (words-source.json).
 * No Scribe run. The alignment ran 0.05–0.25 s late in places (most on
 * "SNAP!" and "The fish came for dinner…"), so each phrase between pauses is
 * stretched linearly onto where its sound really is (silencedetect at -40 dB
 * and the waveform: a phrase starts where the sound comes back and ends where
 * the pause begins; "SNAP!" is 12.06–12.43 s).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…Free worm, they said. Turns out / this turtle goes fishing…"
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
  { text: 'This', start: 0.080, end: 0.218 },
  { text: 'turtle', start: 0.287, end: 0.565 },
  { text: 'goes', start: 0.600, end: 0.773 },
  { text: 'fishing…', start: 0.912, end: 1.458 },
  { text: 'with', start: 1.732, end: 1.865 },
  { text: 'its', start: 1.998, end: 2.130 },
  { text: 'TONGUE!', start: 2.163, end: 2.713 },
  { text: 'It', start: 2.994, end: 3.012 },
  { text: 'lies', start: 3.153, end: 3.295 },
  { text: 'still', start: 3.365, end: 3.578 },
  { text: 'on', start: 3.613, end: 3.648 },
  { text: 'the', start: 3.718, end: 3.789 },
  { text: 'river', start: 3.895, end: 4.002 },
  { text: 'bottom,', start: 4.072, end: 4.567 },
  { text: 'mouth', start: 4.725, end: 5.003 },
  { text: 'wide', start: 5.142, end: 5.420 },
  { text: 'open,', start: 5.559, end: 5.906 },
  { text: 'and', start: 6.082, end: 6.189 },
  { text: 'wiggles', start: 6.259, end: 6.542 },
  { text: 'a', start: 6.612, end: 6.683 },
  { text: 'little', start: 6.754, end: 6.965 },
  { text: 'worm.', start: 7.142, end: 7.460 },
  { text: 'Except', start: 7.747, end: 8.023 },
  { text: 'the', start: 8.092, end: 8.161 },
  { text: 'worm', start: 8.229, end: 8.437 },
  { text: 'is', start: 8.506, end: 8.712 },
  { text: 'PART', start: 8.781, end: 8.988 },
  { text: 'of', start: 9.022, end: 9.057 },
  { text: 'its', start: 9.160, end: 9.264 },
  { text: 'tongue!', start: 9.299, end: 9.746 },
  { text: 'A', start: 10.025, end: 10.049 },
  { text: 'fish', start: 10.124, end: 10.347 },
  { text: 'swims', start: 10.421, end: 10.643 },
  { text: 'in', start: 10.717, end: 10.866 },
  { text: 'for', start: 10.902, end: 10.940 },
  { text: 'a', start: 11.013, end: 11.087 },
  { text: 'snack…', start: 11.162, end: 11.755 },
  { text: 'SNAP!', start: 12.060, end: 12.430 },
  { text: 'The', start: 12.950, end: 13.030 },
  { text: 'fish', start: 13.150, end: 13.270 },
  { text: 'came', start: 13.350, end: 13.510 },
  { text: 'for', start: 13.590, end: 13.670 },
  { text: 'dinner…', start: 13.856, end: 14.270 },
  { text: 'and', start: 14.462, end: 14.597 },
  { text: 'it', start: 14.732, end: 14.867 },
  { text: 'WAS', start: 14.935, end: 15.137 },
  { text: 'dinner.', start: 15.204, end: 15.610 },
  { text: 'And', start: 15.893, end: 15.918 },
  { text: 'this', start: 15.991, end: 16.064 },
  { text: 'turtle', start: 16.136, end: 16.356 },
  { text: 'can', start: 16.429, end: 16.502 },
  { text: 'top', start: 16.575, end: 16.867 },
  { text: 'TWO', start: 16.904, end: 17.086 },
  { text: 'hundred', start: 17.231, end: 17.597 },
  { text: 'pounds!', start: 17.670, end: 18.326 },
  { text: 'Free', start: 18.567, end: 18.716 },
  { text: 'worm,', start: 18.790, end: 19.050 },
  { text: 'they', start: 19.088, end: 19.238 },
  { text: 'said.', start: 19.311, end: 19.721 },
  { text: 'Turns', start: 19.981, end: 20.214 },
  { text: 'out', start: 20.272, end: 20.562 },
];
