/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation). voice-take.mp3 is the raw take (21.2 s); voice.mp3
 * is it with eight pauses over 0.35 s cut to 0.25 s (19.9 s of sound) and
 * sped up 1.11x with atempo (pitch kept): the last word ends 0.3 s before the
 * 18 s loop point.
 *
 * WORDS are timed in voice.mp3 itself: ElevenLabs' own alignment of the take
 * (words-source.json; the audio tags dropped) remapped through the cuts and
 * the tempo, so TEMPO is 1. Word edges at the pauses are set from the
 * waveform (silencedetect at -40 dB on voice.mp3): a word after a pause starts
 * where the sound comes back and the word before it ends where the pause begins.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…remember, for the real show, / Watch this octopus… while it SLEEPS."
 */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 18;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'Watch', start: 0.111, end: 0.288 },
  { text: 'this', start: 0.360, end: 0.505 },
  { text: 'octopus…', start: 0.649, end: 1.306 },
  { text: 'while', start: 1.570, end: 1.730 },
  { text: 'it', start: 1.802, end: 1.946 },
  { text: 'SLEEPS.', start: 2.018, end: 2.556 },
  { text: "It's", start: 3.198, end: 3.315 },
  { text: 'changing', start: 3.387, end: 3.676 },
  { text: 'color!', start: 3.748, end: 4.108 },
  { text: 'Pale…', start: 4.317, end: 4.772 },
  { text: 'then', start: 5.012, end: 5.205 },
  { text: 'dark…', start: 5.278, end: 5.586 },
  { text: 'then', start: 5.799, end: 5.939 },
  { text: 'flashing', start: 6.011, end: 6.371 },
  { text: 'patterns!', start: 6.443, end: 6.944 },
  { text: 'Scientists', start: 7.165, end: 7.664 },
  { text: 'say', start: 7.736, end: 7.808 },
  { text: 'its', start: 7.916, end: 8.024 },
  { text: 'brain', start: 8.169, end: 8.313 },
  { text: 'looks', start: 8.457, end: 8.601 },
  { text: 'almost', start: 8.673, end: 8.961 },
  { text: 'awake…', start: 9.069, end: 9.468 },
  { text: 'maybe', start: 9.719, end: 10.021 },
  { text: "it's", start: 10.057, end: 10.165 },
  { text: 'even', start: 10.309, end: 10.454 },
  { text: 'DREAMING.', start: 10.490, end: 10.960 },
  { text: 'Hopefully', start: 11.860, end: 12.183 },
  { text: 'about', start: 12.291, end: 12.399 },
  { text: 'crabs,', start: 12.472, end: 13.048 },
  { text: 'not', start: 13.120, end: 13.336 },
  { text: 'sharks!', start: 13.408, end: 13.814 },
  { text: 'So', start: 14.022, end: 14.153 },
  { text: 'the', start: 14.189, end: 14.225 },
  { text: 'next', start: 14.297, end: 14.442 },
  { text: 'time', start: 14.550, end: 14.658 },
  { text: 'your', start: 14.730, end: 14.802 },
  { text: 'cat', start: 14.874, end: 15.090 },
  { text: 'twitches', start: 15.126, end: 15.378 },
  { text: 'in', start: 15.451, end: 15.487 },
  { text: 'its', start: 15.523, end: 15.667 },
  { text: 'sleep…', start: 15.811, end: 15.973 },
  { text: 'remember,', start: 16.182, end: 16.638 },
  { text: 'for', start: 16.858, end: 16.921 },
  { text: 'the', start: 16.993, end: 17.065 },
  { text: 'real', start: 17.137, end: 17.281 },
  { text: 'show,', start: 17.426, end: 17.686 },
];
