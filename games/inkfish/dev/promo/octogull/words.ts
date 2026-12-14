/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (voice-take.mp3 is the
 * raw take), its pauses tightened and sped up 1.1002x so the last word
 * ends 0.3 s before the 19.5 s loop point. WORDS are its words with start
 * and end times in voice.mp3 itself: ElevenLabs' own alignment of the take,
 * remapped through the cuts and the tempo (words-source.json; the audio tags
 * dropped), written as the script spells them (caps and punctuation for the
 * captions). No Scribe run. Six edges are set from the waveform (silencedetect
 * at -40 dB, 2026-12-12): where "seagull!", "breakwater…", "below.", "UNDER!"
 * and the last word "of" fall silent, and "it UNDER!" split at its gap.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…until they saw the photos of / an OCTOPUS… catching a seagull!"
 */

/** The tempo the voice is played at here: voice.mp3 is already sped up. */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 19.5;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'An', start: 0.191, end: 0.218 },
  { text: 'OCTOPUS…', start: 0.291, end: 1.236 },
  { text: 'catching', start: 1.345, end: 1.527 },
  { text: 'a', start: 1.6, end: 1.709 },
  { text: 'seagull!', start: 1.818, end: 2.29 },
  { text: 'In', start: 2.618, end: 2.633 },
  { text: 'Victoria,', start: 2.705, end: 3.178 },
  { text: 'Canada,', start: 3.214, end: 3.796 },
  { text: 'a', start: 3.869, end: 3.941 },
  { text: 'gull', start: 3.978, end: 4.232 },
  { text: 'sat', start: 4.305, end: 4.45 },
  { text: 'on', start: 4.487, end: 4.523 },
  { text: 'the', start: 4.596, end: 4.668 },
  { text: 'water', start: 4.814, end: 4.959 },
  { text: 'by', start: 4.996, end: 5.032 },
  { text: 'the', start: 5.105, end: 5.177 },
  { text: 'breakwater…', start: 5.323, end: 5.78 },
  { text: 'when', start: 6.089, end: 6.162 },
  { text: 'an', start: 6.271, end: 6.38 },
  { text: 'arm', start: 6.453, end: 6.743 },
  { text: 'came', start: 6.816, end: 6.889 },
  { text: 'up', start: 6.962, end: 7.034 },
  { text: 'from', start: 7.107, end: 7.18 },
  { text: 'below.', start: 7.398, end: 7.66 },
  { text: 'A', start: 7.96, end: 8.105 },
  { text: 'giant', start: 8.178, end: 8.469 },
  { text: 'Pacific', start: 8.687, end: 8.905 },
  { text: 'octopus', start: 8.978, end: 9.414 },
  { text: 'wrapped', start: 9.559, end: 9.777 },
  { text: 'it', start: 9.814, end: 9.85 },
  { text: 'up', start: 9.923, end: 10.068 },
  { text: 'and', start: 10.177, end: 10.286 },
  { text: 'pulled', start: 10.323, end: 10.505 },
  { text: 'it', start: 10.42, end: 10.62 },
  { text: 'UNDER!', start: 10.79, end: 11.23 },
  { text: 'Seagulls', start: 12.213, end: 12.541 },
  { text: 'steal', start: 12.613, end: 12.904 },
  { text: "everybody's", start: 12.977, end: 13.413 },
  { text: 'lunch.', start: 13.486, end: 14.068 },
  { text: 'This', start: 14.14, end: 14.286 },
  { text: 'time,', start: 14.358, end: 14.722 },
  { text: 'the', start: 14.795, end: 14.867 },
  { text: 'lunch', start: 14.94, end: 15.231 },
  { text: 'fought', start: 15.304, end: 15.595 },
  { text: 'back!', start: 15.667, end: 16.219 },
  { text: 'And', start: 16.291, end: 16.51 },
  { text: 'nobody', start: 16.546, end: 16.873 },
  { text: 'believed', start: 16.946, end: 17.237 },
  { text: 'it…', start: 17.309, end: 17.721 },
  { text: 'until', start: 17.843, end: 17.964 },
  { text: 'they', start: 18.037, end: 18.182 },
  { text: 'saw', start: 18.23, end: 18.327 },
  { text: 'the', start: 18.4, end: 18.473 },
  { text: 'photos', start: 18.655, end: 18.836 },
  { text: 'of', start: 18.909, end: 19.06 },
];
