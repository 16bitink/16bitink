/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (eleven_v4), voice-take.mp3 with its tempo already set so the last word
 * ends about 0.3 s before the 21 s loop point. WORDS are its words with start
 * and end times in voice.mp3, from ElevenLabs Scribe (one run, flow
 * YFegvP38cZdFZdtwhWNi, no tags echoed); the first word's start and the last
 * word's end come from silencedetect. Spelling, CAPS and "…" follow the
 * script (Scribe heard "FOUR hundred" as "400", which is how it is shown).
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…look again, because / this hermit crab moved into a bottle CAP!"
 */
export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

/** A time in voice.mp3, in the loop (the voice starts with it). */
export const inVoice = (voiceSeconds: number): number => voiceSeconds;

export const WORDS: readonly Word[] = [
  { text: 'This', start: 0.07, end: 0.32 },
  { text: 'hermit', start: 0.4, end: 0.66 },
  { text: 'crab', start: 0.74, end: 0.94 },
  { text: 'moved', start: 1.0, end: 1.14 },
  { text: 'into', start: 1.18, end: 1.34 },
  { text: 'a', start: 1.4, end: 1.52 },
  { text: 'bottle', start: 1.56, end: 1.84 },
  { text: 'CAP!', start: 1.92, end: 2.22 },
  { text: 'In', start: 2.68, end: 2.76 },
  { text: '2024,', start: 2.94, end: 3.72 },
  { text: 'scientists', start: 4.04, end: 4.46 },
  { text: 'searched', start: 4.52, end: 4.78 },
  { text: 'beach', start: 4.86, end: 5.06 },
  { text: 'photos', start: 5.12, end: 5.4 },
  { text: 'from', start: 5.44, end: 5.68 },
  { text: 'all', start: 5.78, end: 5.92 },
  { text: 'over', start: 5.98, end: 6.12 },
  { text: 'the', start: 6.16, end: 6.24 },
  { text: 'world…', start: 6.3, end: 6.62 },
  { text: 'and', start: 6.92, end: 7.02 },
  { text: 'found', start: 7.16, end: 7.34 },
  { text: 'nearly', start: 7.38, end: 7.76 },
  { text: '400', start: 7.84, end: 8.66 },
  { text: 'hermit', start: 8.72, end: 8.98 },
  { text: 'crabs', start: 9.06, end: 9.36 },
  { text: 'living', start: 9.44, end: 9.62 },
  { text: 'in', start: 9.66, end: 9.72 },
  { text: 'our', start: 9.74, end: 9.86 },
  { text: 'trash.', start: 9.92, end: 10.44 },
  { text: 'Most', start: 10.96, end: 11.2 },
  { text: 'of', start: 11.26, end: 11.32 },
  { text: 'it…', start: 11.38, end: 11.48 },
  { text: 'plastic.', start: 11.92, end: 12.48 },
  { text: 'Caps,', start: 13.32, end: 13.76 },
  { text: 'cans,', start: 13.96, end: 14.44 },
  { text: 'bits', start: 14.66, end: 14.8 },
  { text: 'of', start: 14.84, end: 14.92 },
  { text: 'glass.', start: 14.96, end: 15.38 },
  { text: 'Home', start: 15.8, end: 16.04 },
  { text: 'sweet', start: 16.14, end: 16.36 },
  { text: 'home.', start: 16.4, end: 16.68 },
  { text: 'So', start: 17.1, end: 17.2 },
  { text: 'if', start: 17.26, end: 17.34 },
  { text: 'you', start: 17.4, end: 17.5 },
  { text: 'see', start: 17.56, end: 17.66 },
  { text: 'a', start: 17.72, end: 17.8 },
  { text: 'shell', start: 17.86, end: 18.08 },
  { text: 'walking', start: 18.14, end: 18.4 },
  { text: 'on', start: 18.44, end: 18.5 },
  { text: 'the', start: 18.54, end: 18.6 },
  { text: 'beach,', start: 18.66, end: 18.94 },
  { text: 'look', start: 19.34, end: 19.44 },
  { text: 'again,', start: 19.5, end: 19.86 },
  { text: 'because', start: 20.12, end: 20.7 },
];
