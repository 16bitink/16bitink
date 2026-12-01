/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read; voice-take.mp3 is the
 * raw take, voice.mp3 has the tempo already set so the last word ends about
 * 0.3 s before the 19.5 s loop point. WORDS are voice.mp3's own words with
 * start and end times (ElevenLabs Scribe, 2026-12-01, flow
 * ncDzwfyIrwGYAh9wk4Nb), so TEMPO is 1. Written as the script spells them
 * (caps and punctuation for the captions; "tiger fish" as one word,
 * "THREE hundred" as "300", "fifteen" as "15"). Word edges round the pauses
 * are fixed from the waveform (silencedetect at -40 dB): a word after a pause
 * starts where the sound comes back, the word before ends where the pause
 * begins; the first word starts with the file, the last ends where it fades
 * (19.15 s, at -35 dB).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…Because down there, / this fish hunts birds IN THE AIR!"
 */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 19.5;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.02, end: 0.329 },
  { text: 'fish', start: 0.423, end: 0.64 },
  { text: 'hunts', start: 0.72, end: 0.92 },
  { text: 'birds', start: 1.04, end: 1.34 },
  { text: 'IN', start: 1.42, end: 1.48 },
  { text: 'THE', start: 1.54, end: 1.62 },
  { text: 'AIR!', start: 1.82, end: 2.243 },
  { text: 'Swallows', start: 2.63, end: 3.32 },
  { text: 'skim', start: 3.38, end: 3.62 },
  { text: 'low', start: 3.76, end: 3.98 },
  { text: 'over', start: 4.059, end: 4.22 },
  { text: 'a', start: 4.26, end: 4.32 },
  { text: 'lake', start: 4.36, end: 4.54 },
  { text: 'in', start: 4.58, end: 4.68 },
  { text: 'South', start: 4.72, end: 4.9 },
  { text: 'Africa…', start: 4.96, end: 5.472 },
  { text: 'and', start: 5.708, end: 5.82 },
  { text: 'a', start: 5.84, end: 5.92 },
  { text: 'tigerfish', start: 6.0, end: 6.52 },
  { text: 'LAUNCHES', start: 6.68, end: 7.04 },
  { text: 'out', start: 7.08, end: 7.16 },
  { text: 'of', start: 7.18, end: 7.22 },
  { text: 'the', start: 7.24, end: 7.3 },
  { text: 'water', start: 7.36, end: 7.56 },
  { text: 'and', start: 7.6, end: 7.68 },
  { text: 'grabs', start: 7.76, end: 8.08 },
  { text: 'one', start: 8.14, end: 8.24 },
  { text: 'mid-flight!', start: 8.3, end: 8.888 },
  { text: 'In', start: 9.211, end: 9.32 },
  { text: '2014,', start: 9.46, end: 10.04 },
  { text: 'scientists', start: 10.26, end: 10.7 },
  { text: 'filmed', start: 10.8, end: 10.98 },
  { text: 'it', start: 11.0, end: 11.08 },
  { text: 'for', start: 11.14, end: 11.2 },
  { text: 'the', start: 11.24, end: 11.4 },
  { text: 'very', start: 11.44, end: 11.62 },
  { text: 'first', start: 11.72, end: 11.92 },
  { text: 'time.', start: 11.98, end: 12.292 },
  { text: 'They', start: 12.564, end: 12.68 },
  { text: 'counted', start: 12.74, end: 12.96 },
  { text: 'about', start: 13.02, end: 13.26 },
  { text: '300', start: 13.32, end: 13.9 },
  { text: 'catches', start: 14.0, end: 14.32 },
  { text: 'in', start: 14.36, end: 14.5 },
  { text: '15', start: 14.56, end: 14.98 },
  { text: 'days.', start: 15.04, end: 15.441 },
  { text: 'Flying', start: 15.762, end: 16.1 },
  { text: 'low', start: 16.16, end: 16.3 },
  { text: 'over', start: 16.36, end: 16.52 },
  { text: 'water?', start: 16.62, end: 17.025 },
  { text: 'Bad', start: 17.174, end: 17.5 },
  { text: 'idea.', start: 17.56, end: 17.915 },
  { text: 'Because', start: 18.227, end: 18.52 },
  { text: 'down', start: 18.56, end: 18.76 },
  { text: 'there,', start: 18.82, end: 19.15 },
];

/** When a word starts in voice.mp3 (the first one whose text begins with `text`, from `after`). */
export function wordAt(text: string, after = 0): number {
  const w = WORDS.find((x) => x.start >= after && x.text.toLowerCase().startsWith(text.toLowerCase()));
  if (!w) throw new Error(`no word "${text}" after ${after}`);
  return w.start / TEMPO;
}
