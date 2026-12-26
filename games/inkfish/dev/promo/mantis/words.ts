/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read; voice-take.mp3 is the
 * raw take (25.28 s). voice.mp3 has its pauses tightened to about 0.25 s
 * (25.28 s → 24.13 s; the one before "he looked at the glass" kept a little
 * longer, for the joke) and the tempo set (1.081x with atempo, pitch kept), so
 * the last word ends 0.3 s before the 22.5 s loop point. WORDS are voice.mp3's
 * own words: ElevenLabs' alignment of the take (words-source.json) remapped
 * through the cuts and the tempo, so TEMPO is 1; edges round the pauses are
 * from the waveform (silencedetect on voice.mp3). The chuckle after
 * "aquarium!" is left unwritten.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…a tougher tank, because / this shrimp punched a HOLE in his aquarium!"
 */
export const TEMPO = 1;

/** The tempo voice.mp3 was sped up by (atempo), for the record. */
export const VOICE_TEMPO = 1.081;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 22.5;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.108, end: 0.296 },
  { text: 'shrimp', start: 0.370, end: 0.666 },
  { text: 'punched', start: 0.740, end: 0.962 },
  { text: 'a', start: 1.036, end: 1.110 },
  { text: 'HOLE', start: 1.184, end: 1.406 },
  { text: 'in', start: 1.443, end: 1.480 },
  { text: 'his', start: 1.554, end: 1.628 },
  { text: 'aquarium!', start: 1.739, end: 2.355 },
  { text: 'His', start: 3.127, end: 3.201 },
  { text: 'name', start: 3.275, end: 3.423 },
  { text: 'was', start: 3.497, end: 3.571 },
  { text: 'Tyson.', start: 3.645, end: 4.168 },
  { text: 'Of', start: 4.341, end: 4.534 },
  { text: 'course', start: 4.608, end: 4.830 },
  { text: 'it', start: 4.904, end: 4.978 },
  { text: 'was.', start: 5.126, end: 5.285 },
  { text: "He's", start: 5.495, end: 5.616 },
  { text: 'a', start: 5.690, end: 5.764 },
  { text: 'mantis', start: 5.838, end: 6.208 },
  { text: 'shrimp,', start: 6.245, end: 6.534 },
  { text: 'four', start: 6.763, end: 6.948 },
  { text: 'inches', start: 7.023, end: 7.245 },
  { text: 'long…', start: 7.319, end: 7.638 },
  { text: 'ten', start: 7.864, end: 7.975 },
  { text: 'centimeters.', start: 8.050, end: 8.583 },
  { text: 'And', start: 8.800, end: 8.919 },
  { text: 'his', start: 9.030, end: 9.141 },
  { text: 'kind', start: 9.252, end: 9.363 },
  { text: 'punch', start: 9.437, end: 9.807 },
  { text: 'so', start: 9.881, end: 9.955 },
  { text: 'fast,', start: 10.104, end: 10.622 },
  { text: 'the', start: 10.696, end: 10.770 },
  { text: 'water', start: 10.955, end: 11.140 },
  { text: 'BOILS', start: 11.214, end: 11.510 },
  { text: 'into', start: 11.584, end: 11.806 },
  { text: 'bubbles!', start: 11.954, end: 12.304 },
  { text: 'Snails?', start: 12.520, end: 13.097 },
  { text: 'Smashed.', start: 13.257, end: 13.881 },
  { text: 'Crabs?', start: 14.138, end: 14.638 },
  { text: 'Cracked.', start: 14.857, end: 15.399 },
  { text: 'Then,', start: 15.642, end: 16.284 },
  { text: 'England,', start: 16.358, end: 16.950 },
  { text: '1998…', start: 17.024, end: 17.896 },
  { text: 'he', start: 18.219, end: 18.301 },
  { text: 'looked', start: 18.338, end: 18.449 },
  { text: 'at', start: 18.486, end: 18.523 },
  { text: 'the', start: 18.560, end: 18.597 },
  { text: 'glass.', start: 18.671, end: 19.169 },
  { text: 'BAM!', start: 19.410, end: 19.874 },
  { text: 'They', start: 20.101, end: 20.179 },
  { text: 'moved', start: 20.253, end: 20.401 },
  { text: 'him', start: 20.475, end: 20.549 },
  { text: 'to', start: 20.586, end: 20.623 },
  { text: 'a', start: 20.697, end: 20.771 },
  { text: 'tougher', start: 20.808, end: 21.068 },
  { text: 'tank,', start: 21.142, end: 21.500 },
  { text: 'because', start: 21.683, end: 22.210 },
];
