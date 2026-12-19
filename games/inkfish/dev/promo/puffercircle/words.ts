/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read; voice-take.mp3 is the
 * raw take (25.20 s). voice.mp3 has its pauses tightened to 0.25 s (25.20 s →
 * 24.37 s) and the tempo set (1.086x with atempo, pitch kept), so the last
 * word ends 0.3 s before the 22.5 s loop point. WORDS are voice.mp3's own
 * words: ElevenLabs' own alignment of the take, remapped through the cuts and
 * the tempo (words-source.json; audio tags dropped), so TEMPO is 1. Word edges
 * round the pauses are fixed from the waveform (silencedetect on voice.mp3):
 * a word before a pause ends where the pause begins, a word after it starts
 * where the sound comes back, and the laugh after "meters!" is left unwritten.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…on a date… remember, / This tiny fish built THAT!"
 */
export const TEMPO = 1;

/** The tempo voice.mp3 was sped up by (atempo), for the record. */
export const VOICE_TEMPO = 1.086;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 22.5;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.074, end: 0.295 },
  { text: 'tiny', start: 0.442, end: 0.810 },
  { text: 'fish', start: 1.031, end: 1.252 },
  { text: 'built', start: 1.326, end: 1.621 },
  { text: 'THAT!', start: 1.694, end: 2.150 },
  { text: 'A', start: 2.407, end: 2.482 },
  { text: 'pufferfish', start: 2.556, end: 3.072 },
  { text: 'just', start: 3.145, end: 3.293 },
  { text: 'five', start: 3.440, end: 3.661 },
  { text: 'inches', start: 3.698, end: 3.956 },
  { text: 'long,', start: 4.029, end: 4.310 },
  { text: 'twelve', start: 4.480, end: 4.619 },
  { text: 'centimeters…', start: 4.766, end: 5.227 },
  { text: 'spends', start: 5.537, end: 5.797 },
  { text: 'about', start: 5.871, end: 6.018 },
  { text: 'a', start: 6.055, end: 6.092 },
  { text: 'week', start: 6.239, end: 6.460 },
  { text: 'drawing', start: 6.534, end: 6.755 },
  { text: 'a', start: 6.828, end: 6.902 },
  { text: 'circle', start: 6.976, end: 7.197 },
  { text: 'in', start: 7.270, end: 7.344 },
  { text: 'the', start: 7.381, end: 7.418 },
  { text: 'sand,', start: 7.491, end: 7.790 },
  { text: 'six', start: 7.965, end: 8.256 },
  { text: 'feet', start: 8.287, end: 8.412 },
  { text: 'wide!', start: 8.489, end: 9.135 },
  { text: "That's", start: 9.316, end: 9.628 },
  { text: 'two', start: 9.701, end: 9.775 },
  { text: 'meters!', start: 9.922, end: 10.400 },
  { text: 'Swimming,', start: 11.370, end: 11.911 },
  { text: 'flapping', start: 11.948, end: 12.206 },
  { text: 'its', start: 12.280, end: 12.427 },
  { text: 'fins,', start: 12.501, end: 13.016 },
  { text: 'day', start: 13.127, end: 13.237 },
  { text: 'after', start: 13.311, end: 13.532 },
  { text: 'day.', start: 13.605, end: 13.848 },
  { text: 'All', start: 14.094, end: 14.291 },
  { text: 'to', start: 14.365, end: 14.438 },
  { text: 'impress', start: 14.512, end: 14.807 },
  { text: 'a', start: 14.880, end: 14.954 },
  { text: 'female,', start: 15.028, end: 15.617 },
  { text: 'scientists', start: 15.691, end: 16.059 },
  { text: 'think.', start: 16.133, end: 16.337 },
  { text: 'If', start: 16.557, end: 16.707 },
  { text: 'she', start: 16.781, end: 16.855 },
  { text: 'likes', start: 16.928, end: 17.149 },
  { text: 'it…', start: 17.223, end: 17.320 },
  { text: 'she', start: 17.564, end: 17.665 },
  { text: 'lays', start: 17.739, end: 17.960 },
  { text: 'her', start: 18.033, end: 18.107 },
  { text: 'eggs', start: 18.144, end: 18.328 },
  { text: 'right', start: 18.549, end: 18.696 },
  { text: 'in', start: 18.733, end: 18.770 },
  { text: 'the', start: 18.807, end: 18.844 },
  { text: 'middle!', start: 18.917, end: 19.149 },
  { text: 'So', start: 19.386, end: 19.494 },
  { text: 'next', start: 19.568, end: 19.715 },
  { text: 'time', start: 19.825, end: 19.936 },
  { text: 'you', start: 20.010, end: 20.083 },
  { text: 'think', start: 20.194, end: 20.304 },
  { text: 'you', start: 20.378, end: 20.525 },
  { text: 'tried', start: 20.599, end: 20.820 },
  { text: 'hard', start: 20.894, end: 20.967 },
  { text: 'on', start: 21.041, end: 21.115 },
  { text: 'a', start: 21.120, end: 21.170 },
  { text: 'date…', start: 21.170, end: 21.399 },
  { text: 'remember,', start: 21.738, end: 22.170 },
];
