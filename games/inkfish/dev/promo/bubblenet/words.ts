/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4). voice-take.mp3 is the raw take (25.0 s);
 * voice.mp3 is it with every pause over 0.35 s cut to 0.25 s and sped up
 * 1.061x with atempo (pitch kept), so the last word ends 0.3 s before the
 * 22.5 s loop point.
 *
 * WORDS are timed in voice.mp3 itself, so TEMPO is 1: ElevenLabs' alignment
 * (words-source.json) remapped through the cuts and the tempo, each run of
 * words between two pauses stretched onto the sound silencedetect (-40 dB)
 * finds. A chuckle (17.0 to 17.6 s) sits before "Dinner".
 *
 * The script ends mid-sentence so the first line finishes it: "And that's how
 * / These whales just built a TRAP... out of bubbles!"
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
  { text: 'These', start: 0.038, end: 0.249 },
  { text: 'whales', start: 0.389, end: 0.671 },
  { text: 'just', start: 0.741, end: 0.811 },
  { text: 'built', start: 0.881, end: 1.022 },
  { text: 'a', start: 1.092, end: 1.163 },
  { text: 'TRAP\u2026', start: 1.268, end: 1.795 },
  { text: 'out', start: 1.937, end: 2.020 },
  { text: 'of', start: 2.103, end: 2.186 },
  { text: 'bubbles!', start: 2.352, end: 3.016 },
  { text: 'One', start: 3.252, end: 3.399 },
  { text: 'humpback', start: 3.436, end: 3.840 },
  { text: 'dives', start: 3.913, end: 4.207 },
  { text: 'under', start: 4.280, end: 4.354 },
  { text: 'the', start: 4.391, end: 4.427 },
  { text: 'herring,', start: 4.501, end: 4.941 },
  { text: 'and', start: 4.978, end: 5.015 },
  { text: 'blows', start: 5.088, end: 5.309 },
  { text: 'a', start: 5.382, end: 5.456 },
  { text: 'ring,', start: 5.603, end: 5.896 },
  { text: 'round', start: 5.970, end: 6.337 },
  { text: 'and', start: 6.411, end: 6.484 },
  { text: 'round.', start: 6.668, end: 7.035 },
  { text: 'Herring', start: 7.271, end: 7.602 },
  { text: 'HATE', start: 7.839, end: 8.155 },
  { text: 'bubbles.', start: 8.234, end: 8.708 },
  { text: 'So', start: 8.943, end: 8.999 },
  { text: 'they', start: 9.055, end: 9.166 },
  { text: 'bunch', start: 9.221, end: 9.333 },
  { text: 'up\u2026', start: 9.388, end: 9.833 },
  { text: 'tighter\u2026', start: 10.132, end: 10.649 },
  { text: 'tighter\u2026', start: 10.885, end: 11.526 },
  { text: 'Another', start: 11.762, end: 11.818 },
  { text: 'whale', start: 11.897, end: 12.134 },
  { text: 'lets', start: 12.253, end: 12.371 },
  { text: 'out', start: 12.450, end: 12.529 },
  { text: 'a', start: 12.569, end: 12.608 },
  { text: 'loud', start: 12.766, end: 13.082 },
  { text: 'call\u2026', start: 13.161, end: 13.794 },
  { text: 'and', start: 13.918, end: 13.929 },
  { text: 'the', start: 14.006, end: 14.161 },
  { text: 'whole', start: 14.277, end: 14.393 },
  { text: 'team', start: 14.470, end: 14.702 },
  { text: 'shoots', start: 14.857, end: 15.128 },
  { text: 'up,', start: 15.166, end: 15.476 },
  { text: 'mouths', start: 15.631, end: 15.863 },
  { text: 'WIDE', start: 16.017, end: 16.249 },
  { text: 'open!', start: 16.327, end: 16.752 },
  { text: 'Dinner', start: 17.702, end: 17.903 },
  { text: 'for', start: 17.970, end: 18.037 },
  { text: 'ten.', start: 18.104, end: 18.540 },
  { text: 'No', start: 18.776, end: 18.855 },
  { text: 'hands.', start: 18.934, end: 19.528 },
  { text: 'No', start: 19.647, end: 19.805 },
  { text: 'net.', start: 19.884, end: 20.201 },
  { text: 'Just', start: 20.398, end: 20.584 },
  { text: 'air.', start: 20.646, end: 21.143 },
  { text: 'And', start: 21.378, end: 21.505 },
  { text: 'that\'s', start: 21.568, end: 21.757 },
  { text: 'how', start: 21.821, end: 22.200 },
];
