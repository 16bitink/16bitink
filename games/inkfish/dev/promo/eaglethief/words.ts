/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read, voice-take.mp3 (24.4 s).
 * Its pauses were tightened and it was sped up 1.0801× (pitch kept) into
 * voice.mp3 (22.2 s), so the last word ends about 0.3 s before the 22.5 s loop
 * point; TEMPO is 1 because WORDS are already timed in voice.mp3.
 *
 * Where the timings came from: words-source.json (the take's own ElevenLabs
 * alignment, remapped through the cuts and the tempo) came out up to ~0.3 s
 * late against voice.mp3, by a different amount per phrase. So every phrase's
 * first start and last end (and the word edges at the clear gaps inside a
 * phrase) were pinned to voice.mp3's silences (ffmpeg silencedetect, -35 dB,
 * 60 ms), and the words between were mapped linearly from words-source.json.
 * "1784" (said "seventeen eighty-four", one token in the alignment) was
 * stretched to its real length, up to "he".
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "…Sorry, Ben, but / America's national bird… is a THIEF!"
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
  { text: "America's", start: 0.090, end: 0.639 },
  { text: 'national', start: 0.796, end: 1.187 },
  { text: 'bird…', start: 1.275, end: 1.639 },
  { text: 'is', start: 1.940, end: 1.986 },
  { text: 'a', start: 2.032, end: 2.124 },
  { text: 'THIEF!', start: 2.324, end: 2.741 },
  { text: 'This', start: 3.032, end: 3.069 },
  { text: 'osprey', start: 3.145, end: 3.594 },
  { text: 'just', start: 3.658, end: 3.838 },
  { text: 'caught', start: 3.958, end: 4.078 },
  { text: 'a', start: 4.198, end: 4.438 },
  { text: 'fish.', start: 4.536, end: 4.883 },
  { text: 'And', start: 5.174, end: 5.460 },
  { text: 'here', start: 5.531, end: 5.744 },
  { text: 'comes', start: 5.851, end: 5.958 },
  { text: 'the', start: 5.994, end: 6.029 },
  { text: 'bald', start: 6.100, end: 6.315 },
  { text: 'eagle…', start: 6.386, end: 6.991 },
  { text: 'it', start: 7.350, end: 7.386 },
  { text: 'chases', start: 7.422, end: 7.743 },
  { text: 'the', start: 7.815, end: 7.886 },
  { text: 'osprey', start: 7.957, end: 8.243 },
  { text: 'until', start: 8.314, end: 8.529 },
  { text: 'it', start: 8.600, end: 8.671 },
  { text: 'DROPS', start: 8.707, end: 9.028 },
  { text: 'the', start: 9.099, end: 9.171 },
  { text: 'fish,', start: 9.242, end: 9.671 },
  { text: 'then', start: 9.839, end: 9.915 },
  { text: 'snatches', start: 10.029, end: 10.370 },
  { text: 'it', start: 10.408, end: 10.446 },
  { text: 'in', start: 10.522, end: 10.674 },
  { text: 'mid-air!', start: 10.750, end: 11.281 },
  { text: 'Ben', start: 11.896, end: 11.972 },
  { text: 'Franklin', start: 12.048, end: 12.429 },
  { text: 'noticed.', start: 12.505, end: 13.152 },
  { text: 'In', start: 13.465, end: 13.610 },
  { text: '1784', start: 13.682, end: 14.550 },
  { text: 'he', start: 14.580, end: 14.697 },
  { text: 'called', start: 14.769, end: 14.841 },
  { text: 'the', start: 14.914, end: 14.986 },
  { text: 'eagle', start: 15.058, end: 15.349 },
  { text: '"a', start: 15.417, end: 15.539 },
  { text: 'bird', start: 15.660, end: 15.782 },
  { text: 'of', start: 15.903, end: 16.025 },
  { text: 'bad', start: 16.109, end: 16.307 },
  { text: 'moral', start: 16.373, end: 16.637 },
  { text: 'character"!', start: 16.834, end: 17.251 },
  { text: 'And', start: 17.547, end: 17.621 },
  { text: 'in', start: 17.695, end: 17.769 },
  { text: '2024,', start: 17.879, end: 18.693 },
  { text: 'it', start: 18.754, end: 18.819 },
  { text: 'became', start: 18.883, end: 19.078 },
  { text: 'the', start: 19.110, end: 19.142 },
  { text: 'OFFICIAL', start: 19.239, end: 19.596 },
  { text: 'national', start: 19.758, end: 19.919 },
  { text: 'bird', start: 19.984, end: 20.049 },
  { text: 'anyway.', start: 20.114, end: 20.723 },
  { text: 'Sorry,', start: 21.021, end: 21.141 },
  { text: 'Ben,', start: 21.198, end: 21.762 },
  { text: 'but', start: 21.832, end: 22.023 },
];
