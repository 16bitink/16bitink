/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (the chosen take in voice-take.mp3, 21.92 s), its pauses
 * tightened (21.551 s) and sped up with ffmpeg's atempo (1.1224×, pitch
 * kept) so its last word ends about 0.3 s before the 19.5 s loop point.
 * WORDS are the take's own alignment from ElevenLabs, remapped through the
 * cuts and the tempo (words-source.json), so they are times in voice.mp3
 * itself; the audio tags are dropped. The last word's end is set from
 * silencedetect (-40 dB): the voice stops at 19.07 s.
 *
 * The script ends mid-sentence ("It came for eggs… and got") and the loop's
 * first line ("FOUR golf balls… inside ONE python!") finishes it.
 */
export const TEMPO = 1;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'FOUR', start: 0.214, end: 0.428 },
  { text: 'golf', start: 0.57, end: 0.784 },
  { text: 'balls…', start: 0.855, end: 1.319 },
  { text: 'inside', start: 1.425, end: 1.782 },
  { text: 'ONE', start: 1.996, end: 2.138 },
  { text: 'python!', start: 2.281, end: 2.958 },
  { text: 'An', start: 3.154, end: 3.168 },
  { text: 'Australian', start: 3.418, end: 3.667 },
  { text: 'couple', start: 3.738, end: 3.952 },
  { text: 'put', start: 4.024, end: 4.166 },
  { text: 'golf', start: 4.237, end: 4.451 },
  { text: 'balls', start: 4.522, end: 4.665 },
  { text: 'in', start: 4.736, end: 4.772 },
  { text: 'their', start: 4.808, end: 4.95 },
  { text: 'chicken', start: 4.986, end: 5.235 },
  { text: 'coop,', start: 5.306, end: 5.592 },
  { text: 'to', start: 5.663, end: 5.734 },
  { text: 'show', start: 5.805, end: 5.877 },
  { text: 'the', start: 5.948, end: 6.019 },
  { text: 'hens', start: 6.055, end: 6.233 },
  { text: 'where', start: 6.304, end: 6.376 },
  { text: 'to', start: 6.447, end: 6.518 },
  { text: 'lay.', start: 6.661, end: 6.967 },
  { text: 'Then', start: 7.175, end: 7.246 },
  { text: 'a', start: 7.317, end: 7.46 },
  { text: 'carpet', start: 7.567, end: 7.816 },
  { text: 'python', start: 7.888, end: 8.244 },
  { text: 'slid', start: 8.315, end: 8.529 },
  { text: 'in,', start: 8.6, end: 8.885 },
  { text: 'saw', start: 9.028, end: 9.242 },
  { text: 'four', start: 9.313, end: 9.598 },
  { text: 'perfect', start: 9.669, end: 10.026 },
  { text: 'white', start: 10.097, end: 10.24 },
  { text: 'eggs…', start: 10.311, end: 10.84 },
  { text: 'and', start: 10.993, end: 11.024 },
  { text: 'swallowed', start: 11.095, end: 11.523 },
  { text: 'every', start: 11.665, end: 11.95 },
  { text: 'one.', start: 12.021, end: 12.388 },
  { text: 'But', start: 12.56, end: 12.774 },
  { text: 'golf', start: 12.846, end: 13.059 },
  { text: 'balls', start: 13.131, end: 13.344 },
  { text: "don't", start: 13.416, end: 13.558 },
  { text: 'digest.', start: 13.879, end: 14.342 },
  { text: 'A', start: 14.532, end: 14.603 },
  { text: 'vet', start: 14.71, end: 14.817 },
  { text: 'cut', start: 14.888, end: 14.959 },
  { text: 'them', start: 15.031, end: 15.102 },
  { text: 'out,', start: 15.173, end: 15.411 },
  { text: 'and', start: 15.434, end: 15.458 },
  { text: 'the', start: 15.53, end: 15.601 },
  { text: 'snake', start: 15.672, end: 15.886 },
  { text: 'made', start: 15.957, end: 16.028 },
  { text: 'a', start: 16.171, end: 16.207 },
  { text: 'FULL', start: 16.242, end: 16.385 },
  { text: 'recovery!', start: 16.456, end: 17.062 },
  { text: 'It', start: 17.276, end: 17.347 },
  { text: 'came', start: 17.418, end: 17.632 },
  { text: 'for', start: 17.703, end: 17.775 },
  { text: 'eggs…', start: 17.846, end: 18.452 },
  { text: 'and', start: 18.487, end: 18.701 },
  { text: 'got', start: 18.772, end: 19.07 },
];
