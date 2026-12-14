/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read; voice-take.mp3 is the
 * raw take (goosefish-2.mp3). voice.mp3 has its pauses tightened (24.64 s →
 * 24.134 s) and the tempo set (1.0871×), so the last word ends
 * about 0.3 s before the 22.5 s loop point. WORDS are voice.mp3's own words
 * with start and end times: ElevenLabs' own alignment of the take, remapped
 * through the cuts and the tempo (words-source.json; audio tags dropped), so
 * TEMPO is 1. Written as the script spells them (caps and punctuation for
 * the captions). Word edges round the pauses are fixed from the waveform
 * (silencedetect at -40 dB): a word before a pause ends where the pause
 * begins, "So" starts where the sound comes back, and the last word ends
 * where it fades (22.05 s).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…goes bird-watching… and then / This fish eats BIRDS…"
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
  { text: 'This', start: 0.147, end: 0.294 },
  { text: 'fish', start: 0.442, end: 0.589 },
  { text: 'eats', start: 0.662, end: 0.883 },
  { text: 'BIRDS…', start: 1.104, end: 1.84 },
  { text: 'hundreds', start: 1.877, end: 2.208 },
  { text: 'of', start: 2.281, end: 2.355 },
  { text: 'feet', start: 2.392, end: 2.576 },
  { text: 'down!', start: 2.649, end: 3.069 },
  { text: 'Fishermen', start: 3.407, end: 3.775 },
  { text: 'south', start: 3.885, end: 3.996 },
  { text: 'of', start: 4.069, end: 4.143 },
  { text: 'Cape', start: 4.216, end: 4.364 },
  { text: 'Cod', start: 4.511, end: 4.658 },
  { text: 'pulled', start: 4.731, end: 4.879 },
  { text: 'up', start: 4.989, end: 5.099 },
  { text: 'goosefish,', start: 5.136, end: 5.835 },
  { text: 'the', start: 5.909, end: 5.982 },
  { text: 'fish', start: 6.093, end: 6.203 },
  { text: 'you', start: 6.277, end: 6.35 },
  { text: 'know', start: 6.424, end: 6.498 },
  { text: 'as', start: 6.571, end: 6.645 },
  { text: 'monkfish,', start: 6.718, end: 7.427 },
  { text: 'and', start: 7.501, end: 7.574 },
  { text: 'found', start: 7.685, end: 7.795 },
  { text: 'little', start: 7.942, end: 8.089 },
  { text: 'seabirds', start: 8.163, end: 8.604 },
  { text: 'called', start: 8.715, end: 8.825 },
  { text: 'dovekies', start: 8.862, end: 9.267 },
  { text: 'inside.', start: 9.34, end: 9.8 },
  { text: 'FOURTEEN', start: 10.15, end: 10.665 },
  { text: 'birds,', start: 10.739, end: 11.254 },
  { text: 'in', start: 11.364, end: 11.475 },
  { text: 'fourteen', start: 11.585, end: 11.916 },
  { text: 'fish!', start: 12.063, end: 12.496 },
  { text: 'So', start: 12.767, end: 13.203 },
  { text: 'how', start: 13.35, end: 13.424 },
  { text: 'does', start: 13.498, end: 13.571 },
  { text: 'a', start: 13.681, end: 13.792 },
  { text: 'bird', start: 13.902, end: 14.013 },
  { text: 'end', start: 14.086, end: 14.16 },
  { text: 'up', start: 14.233, end: 14.307 },
  { text: 'on', start: 14.344, end: 14.381 },
  { text: 'the', start: 14.454, end: 14.528 },
  { text: 'seabed?', start: 14.565, end: 14.993 },
  { text: 'Scientists', start: 15.365, end: 15.733 },
  { text: 'think', start: 15.807, end: 15.88 },
  { text: 'the', start: 15.954, end: 16.028 },
  { text: 'goosefish', start: 16.064, end: 16.469 },
  { text: 'swims', start: 16.506, end: 16.837 },
  { text: 'UP,', start: 16.911, end: 17.279 },
  { text: 'and', start: 17.389, end: 17.499 },
  { text: 'grabs', start: 17.573, end: 17.794 },
  { text: 'them', start: 17.831, end: 17.867 },
  { text: 'at', start: 17.941, end: 18.014 },
  { text: 'the', start: 18.088, end: 18.162 },
  { text: 'surface!', start: 18.382, end: 18.675 },
  { text: 'The', start: 18.962, end: 19.109 },
  { text: 'ugliest', start: 19.183, end: 19.551 },
  { text: 'fish', start: 19.624, end: 19.772 },
  { text: 'in', start: 19.808, end: 19.845 },
  { text: 'the', start: 19.919, end: 19.992 },
  { text: 'sea', start: 20.103, end: 20.213 },
  { text: 'goes', start: 20.287, end: 20.507 },
  { text: 'bird-watching…', start: 20.618, end: 21.226 },
  { text: 'and', start: 21.574, end: 21.685 },
  { text: 'then', start: 21.758, end: 22.045 },
];

/** When a word starts in voice.mp3 (the first one whose text begins with `text`, from `after`). */
export function wordAt(text: string, after = 0): number {
  const w = WORDS.find((x) => x.start >= after && x.text.toLowerCase().startsWith(text.toLowerCase()));
  if (!w) throw new Error(`no word "${text}" after ${after}`);
  return w.start / TEMPO;
}
