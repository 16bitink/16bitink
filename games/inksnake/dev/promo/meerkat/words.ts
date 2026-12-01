/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * on eleven_v4 (voice-take.mp3, 23.6 s), sped up with ffmpeg's atempo (pitch
 * kept) so its last word ends about 0.3 s before the 21 s loop point. WORDS
 * are voice.mp3's own words with their start and end times in it (ElevenLabs
 * Scribe on voice.mp3, one run, 2026-12-01; no audio tags were echoed), so
 * TEMPO is 1. Spelling, capitals and punctuation follow the script. The
 * first word's start and the last word's end are set from the waveform
 * (silencedetect at -50 dB: the voice starts at the file's start, and
 * "because" runs out to 20.68 s).
 *
 * The script ends mid-sentence ("…Not for the scorpion, because") and the
 * loop's first line finishes it ("The real Timon eats SCORPIONS!").
 */
export const TEMPO = 1;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'The', start: 0.03, end: 0.16 }, // 0
  { text: 'real', start: 0.28, end: 0.48 }, // 1
  { text: 'Timon', start: 0.56, end: 0.86 }, // 2
  { text: 'eats', start: 0.94, end: 1.12 }, // 3
  { text: 'SCORPIONS!', start: 1.22, end: 2.0 }, // 4
  { text: 'In', start: 2.32, end: 2.36 }, // 5
  { text: 'the', start: 2.4, end: 2.46 }, // 6
  { text: 'Kalahari,', start: 2.5, end: 3.1 }, // 7
  { text: 'meerkats', start: 3.38, end: 3.82 }, // 8
  { text: 'hunt', start: 3.86, end: 3.98 }, // 9
  { text: 'them', start: 4.0, end: 4.1 }, // 10
  { text: 'for', start: 4.12, end: 4.24 }, // 11
  { text: 'lunch.', start: 4.32, end: 4.62 }, // 12
  { text: 'But', start: 4.76, end: 4.96 }, // 13
  { text: 'a', start: 5.0, end: 5.04 }, // 14
  { text: 'baby', start: 5.22, end: 5.5 }, // 15
  { text: 'meerkat', start: 5.56, end: 5.94 }, // 16
  { text: 'can\'t', start: 6.04, end: 6.24 }, // 17
  { text: 'handle', start: 6.32, end: 6.58 }, // 18
  { text: 'one', start: 6.64, end: 6.78 }, // 19
  { text: 'yet…', start: 6.84, end: 7.02 }, // 20
  { text: 'so', start: 7.34, end: 7.42 }, // 21
  { text: 'the', start: 7.44, end: 7.52 }, // 22
  { text: 'grown-ups', start: 7.58, end: 7.98 }, // 23
  { text: 'bite', start: 8.12, end: 8.26 }, // 24
  { text: 'off', start: 8.3, end: 8.42 }, // 25
  { text: 'the', start: 8.46, end: 8.54 }, // 26
  { text: 'STINGER,', start: 8.62, end: 8.9 }, // 27
  { text: 'and', start: 8.98, end: 9.08 }, // 28
  { text: 'hand', start: 9.2, end: 9.34 }, // 29
  { text: 'it', start: 9.38, end: 9.44 }, // 30
  { text: 'over,', start: 9.52, end: 9.7 }, // 31
  { text: 'still', start: 9.94, end: 10.1 }, // 32
  { text: 'alive,', start: 10.14, end: 10.54 }, // 33
  { text: 'to', start: 10.64, end: 10.74 }, // 34
  { text: 'practise', start: 10.78, end: 11.16 }, // 35
  { text: 'on!', start: 11.26, end: 11.42 }, // 36
  { text: 'Scorpion', start: 12.12, end: 12.56 }, // 37
  { text: 'school.', start: 12.64, end: 12.9 }, // 38
  { text: 'And', start: 13.24, end: 13.32 }, // 39
  { text: 'it', start: 13.36, end: 13.5 }, // 40
  { text: 'works:', start: 13.6, end: 13.98 }, // 41
  { text: 'pups', start: 14.3, end: 14.48 }, // 42
  { text: 'that', start: 14.52, end: 14.64 }, // 43
  { text: 'practised', start: 14.68, end: 15.02 }, // 44
  { text: 'on', start: 15.06, end: 15.16 }, // 45
  { text: 'live', start: 15.22, end: 15.44 }, // 46
  { text: 'ones', start: 15.48, end: 15.64 }, // 47
  { text: 'ALL', start: 15.92, end: 16.14 }, // 48
  { text: 'handled', start: 16.2, end: 16.46 }, // 49
  { text: 'a', start: 16.5, end: 16.58 }, // 50
  { text: 'fresh', start: 16.62, end: 16.8 }, // 51
  { text: 'scorpion', start: 16.86, end: 17.22 }, // 52
  { text: 'later!', start: 17.28, end: 17.56 }, // 53
  { text: 'Hakuna', start: 17.8, end: 18.18 }, // 54
  { text: 'matata?', start: 18.22, end: 18.64 }, // 55
  { text: 'Not', start: 19.02, end: 19.16 }, // 56
  { text: 'for', start: 19.22, end: 19.3 }, // 57
  { text: 'the', start: 19.34, end: 19.4 }, // 58
  { text: 'scorpion,', start: 19.46, end: 19.9 }, // 59
  { text: 'because', start: 20.11, end: 20.68 }, // 60
];
