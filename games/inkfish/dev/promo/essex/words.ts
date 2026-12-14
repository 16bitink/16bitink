/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation), raw take voice-take.mp3 (26.72 s). Its longer
 * pauses were tightened (26.12 s) and it was sped up 1.1022× with ffmpeg's
 * atempo (pitch kept) so the last word ends about 0.3 s before the 24 s loop
 * point. WORDS are timed IN voice.mp3 itself: ElevenLabs' own character
 * alignment for the take, remapped through the cuts and the tempo
 * (words-source.json; audio tags dropped, no Scribe run). Spelling, capitals
 * and punctuation follow the script.
 *
 * The script ends mid-sentence, and the loop's first line finishes it:
 * "…So yes, the real Moby-Dick was / A WHALE that sank a ship…"
 */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 24;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'A', start: 0.073, end: 0.218 },
  { text: 'WHALE', start: 0.290, end: 0.581 },
  { text: 'that', start: 0.653, end: 0.798 },
  { text: 'sank', start: 0.944, end: 1.089 },
  { text: 'a', start: 1.161, end: 1.234 },
  { text: 'ship…', start: 1.307, end: 1.954 },
  { text: 'and', start: 2.027, end: 2.099 },
  { text: 'gave', start: 2.172, end: 2.317 },
  { text: 'us', start: 2.389, end: 2.535 },
  { text: 'Moby-Dick!', start: 2.680, end: 3.621 },
  { text: '1820,', start: 3.960, end: 5.049 },
  { text: 'the', start: 5.086, end: 5.122 },
  { text: 'Pacific.', start: 5.376, end: 5.816 },
  { text: 'A', start: 5.959, end: 6.068 },
  { text: 'huge', start: 6.177, end: 6.467 },
  { text: 'sperm', start: 6.503, end: 6.757 },
  { text: 'whale', start: 6.830, end: 7.048 },
  { text: 'rammed', start: 7.193, end: 7.483 },
  { text: 'the', start: 7.556, end: 7.592 },
  { text: 'whaleship', start: 7.628, end: 7.991 },
  { text: 'Essex…', start: 8.064, end: 8.790 },
  { text: 'turned', start: 8.862, end: 9.008 },
  { text: 'around…', start: 9.080, end: 9.661 },
  { text: 'and', start: 9.733, end: 9.806 },
  { text: 'rammed', start: 9.879, end: 10.096 },
  { text: 'it', start: 10.169, end: 10.205 },
  { text: 'AGAIN!', start: 10.241, end: 10.750 },
  { text: 'The', start: 11.112, end: 11.141 },
  { text: 'ship', start: 11.250, end: 11.359 },
  { text: 'went', start: 11.468, end: 11.577 },
  { text: 'down,', start: 11.758, end: 12.230 },
  { text: 'and', start: 12.266, end: 12.303 },
  { text: 'the', start: 12.375, end: 12.448 },
  { text: 'crew', start: 12.520, end: 12.738 },
  { text: 'drifted', start: 12.811, end: 13.174 },
  { text: 'for', start: 13.283, end: 13.391 },
  { text: 'months', start: 13.464, end: 13.754 },
  { text: 'in', start: 13.827, end: 13.900 },
  { text: 'tiny', start: 13.972, end: 14.190 },
  { text: 'boats.', start: 14.262, end: 14.802 },
  { text: 'The', start: 14.943, end: 15.016 },
  { text: 'first', start: 15.088, end: 15.306 },
  { text: 'mate', start: 15.379, end: 15.597 },
  { text: 'wrote', start: 15.645, end: 15.742 },
  { text: 'it', start: 15.778, end: 15.814 },
  { text: 'all', start: 15.887, end: 15.959 },
  { text: 'down…', start: 16.032, end: 16.535 },
  { text: 'and', start: 16.722, end: 16.752 },
  { text: 'thirty', start: 16.825, end: 17.043 },
  { text: 'years', start: 17.115, end: 17.261 },
  { text: 'later,', start: 17.333, end: 17.769 },
  { text: 'Herman', start: 17.841, end: 18.059 },
  { text: 'Melville', start: 18.132, end: 18.494 },
  { text: 'turned', start: 18.603, end: 18.712 },
  { text: 'it', start: 18.749, end: 18.785 },
  { text: 'into', start: 18.857, end: 19.003 },
  { text: 'the', start: 19.039, end: 19.075 },
  { text: 'most', start: 19.220, end: 19.366 },
  { text: 'famous', start: 19.438, end: 19.728 },
  { text: 'whale', start: 19.801, end: 20.019 },
  { text: 'story', start: 20.091, end: 20.454 },
  { text: 'EVER!', start: 20.527, end: 21.232 },
  { text: 'So', start: 21.305, end: 21.450 },
  { text: 'yes,', start: 21.595, end: 22.176 },
  { text: 'the', start: 22.285, end: 22.393 },
  { text: 'real', start: 22.502, end: 22.611 },
  { text: 'Moby-Dick', start: 22.684, end: 23.119 },
  { text: 'was', start: 23.192, end: 23.700 },
];
