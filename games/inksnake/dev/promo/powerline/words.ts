/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (the chosen take in voice-take.mp3, 25.04 s), sped up with
 * ffmpeg's atempo (1.1207×, pitch kept) so its last word ends at 22.21 s,
 * about 0.3 s before the 22.5 s loop point. WORDS are the take's own
 * alignment from ElevenLabs (returned with the generation, 2026-12-04)
 * divided by the tempo, so they are times in voice.mp3 itself; the audio
 * tags are dropped. The first word's start and the last word's end are set
 * from the waveform (silencedetect at −50 dB). Check a few against the
 * waveform before timing tight beats to them. Checked against silencedetect
 * (−35 dB, 80 ms) on 2026-12-04: the pauses before and after "ZAP!", the
 * sentence ends and the next sentences' first words were moved onto the
 * waveform's own gaps (up to 0.4 s off in the alignment).
 *
 * The script ends mid-sentence ("…the bird has seen this before. Like when")
 * and the loop's first line ("A python climbs a power pole… for ONE tiny
 * bird!") finishes it.
 */
export const TEMPO = 1;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'A', start: 0.02, end: 0.14 },
  { text: 'python', start: 0.32, end: 0.50 },
  { text: 'climbs', start: 0.57, end: 0.79 },
  { text: 'a', start: 0.82, end: 0.86 },
  { text: 'power', start: 0.93, end: 1.14 },
  { text: 'pole…', start: 1.21, end: 1.61 },
  { text: 'for', start: 1.64, end: 1.86 },
  { text: 'ONE', start: 1.93, end: 2.07 },
  { text: 'tiny', start: 2.21, end: 2.43 },
  { text: 'bird!', start: 2.57, end: 2.97 },
  { text: 'The', start: 3.29, end: 3.43 },
  { text: 'bird?', start: 3.50, end: 3.96 },
  { text: "Doesn't", start: 4.14, end: 4.39 },
  { text: 'even', start: 4.43, end: 4.64 },
  { text: 'move.', start: 4.71, end: 5.04 },
  { text: 'Closer…', start: 5.57, end: 6.32 },
  { text: 'closer…', start: 6.50, end: 7.38 },
  { text: 'ZAP!', start: 7.58, end: 8.01 },
  { text: 'The', start: 8.42, end: 8.57 },
  { text: 'bird', start: 8.67, end: 8.78 },
  { text: 'sits', start: 8.85, end: 8.99 },
  { text: 'on', start: 9.07, end: 9.28 },
  { text: 'ONE', start: 9.42, end: 9.57 },
  { text: 'wire,', start: 9.64, end: 10.03 },
  { text: 'so', start: 10.07, end: 10.28 },
  { text: 'no', start: 10.35, end: 10.49 },
  { text: 'current', start: 10.56, end: 10.78 },
  { text: 'flows', start: 10.92, end: 11.06 },
  { text: 'through', start: 11.14, end: 11.21 },
  { text: 'it.', start: 11.28, end: 11.33 },
  { text: 'But', start: 11.70, end: 11.78 },
  { text: 'the', start: 11.85, end: 11.92 },
  { text: 'snake', start: 12.06, end: 12.21 },
  { text: 'touched', start: 12.28, end: 12.42 },
  { text: 'the', start: 12.49, end: 12.56 },
  { text: 'wire', start: 12.74, end: 12.92 },
  { text: 'AND', start: 12.99, end: 13.13 },
  { text: 'the', start: 13.21, end: 13.28 },
  { text: 'pole', start: 13.35, end: 13.42 },
  { text: 'at', start: 13.49, end: 13.63 },
  { text: 'once!', start: 13.71, end: 14.05 },
  { text: 'On', start: 14.61, end: 14.92 },
  { text: 'Guam,', start: 14.99, end: 15.49 },
  { text: 'snakes', start: 15.56, end: 15.78 },
  { text: 'caused', start: 15.85, end: 16.06 },
  { text: 'over', start: 16.13, end: 16.42 },
  { text: 'SIXTEEN', start: 16.49, end: 16.85 },
  { text: 'hundred', start: 17.06, end: 17.35 },
  { text: 'power', start: 17.42, end: 17.63 },
  { text: 'cuts', start: 17.70, end: 17.92 },
  { text: 'in', start: 17.99, end: 18.06 },
  { text: 'twenty', start: 18.17, end: 18.27 },
  { text: 'years.', start: 18.35, end: 18.70 },
  { text: 'So', start: 18.98, end: 19.35 },
  { text: 'yeah…', start: 19.49, end: 19.74 },
  { text: 'the', start: 20.08, end: 20.13 },
  { text: 'bird', start: 20.24, end: 20.34 },
  { text: 'has', start: 20.42, end: 20.49 },
  { text: 'seen', start: 20.56, end: 20.63 },
  { text: 'this', start: 20.70, end: 20.84 },
  { text: 'before.', start: 21.02, end: 21.20 },
  { text: 'Like', start: 21.61, end: 21.77 },
  { text: 'when', start: 21.91, end: 22.20 },
];
