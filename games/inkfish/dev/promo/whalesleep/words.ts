/**
 * The voiceover (voice.mp3): ElevenLabs, voice "Mark – Natural Conversations"
 * (UgBBYS2sOqTuMpoF3BR0, eleven_v4), the directed read (audio tags, caps
 * emphasis and punctuation). voice-take.mp3 is the raw take (23.92 s);
 * voice.mp3 is it with its long pauses cut down to about 0.2 s (22.3 s) and
 * sped up 1.075x with atempo (pitch kept), so the last word ends 0.3 s
 * before the 21 s loop point.
 *
 * WORDS are timed in voice.mp3 itself, so TEMPO is 1: ElevenLabs' own
 * alignment of the take (words-source.json, the audio tags dropped) remapped
 * through the cuts and the tempo, then each run of words between two pauses
 * is stretched onto the sound that silencedetect (-40 dB) finds in
 * voice.mp3, since the remapped alignment drifts up to 0.35 s around the
 * pauses and the chuckle.
 *
 * The script ends mid-sentence so the loop's first line finishes it:
 * "...don't worry, / These giant whales are... ASLEEP." (the wide shot of the
 * forest of whales pushes in to frame 1).
 */
export const TEMPO = 1;

/** Loop length in seconds (a multiple of 1.5 s: whole 30 fps frames and line-boil cycles). */
export const LOOP_S = 21;

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export const WORDS: readonly Word[] = [
  { text: 'These', start: 0.063, end: 0.247 },
  { text: 'giant', start: 0.432, end: 0.739 },
  { text: 'whales', start: 0.862, end: 1.108 },
  { text: 'are\u2026', start: 1.170, end: 1.522 },
  { text: 'ASLEEP.', start: 1.690, end: 2.483 },
  { text: 'Standing', start: 2.663, end: 3.026 },
  { text: 'up!', start: 3.208, end: 3.480 },
  { text: 'Scientists', start: 3.666, end: 4.098 },
  { text: 'think', start: 4.206, end: 4.314 },
  { text: 'sperm', start: 4.386, end: 4.674 },
  { text: 'whales', start: 4.746, end: 4.962 },
  { text: 'nap', start: 5.106, end: 5.321 },
  { text: 'hanging', start: 5.393, end: 5.681 },
  { text: 'straight', start: 5.753, end: 6.041 },
  { text: 'up', start: 6.113, end: 6.185 },
  { text: 'and', start: 6.221, end: 6.257 },
  { text: 'down\u2026', start: 6.329, end: 6.833 },
  { text: 'like', start: 7.001, end: 7.109 },
  { text: 'huge', start: 7.181, end: 7.469 },
  { text: 'pillars', start: 7.541, end: 7.902 },
  { text: 'in', start: 7.938, end: 7.974 },
  { text: 'the', start: 8.046, end: 8.118 },
  { text: 'sea.', start: 8.190, end: 8.579 },
  { text: 'Just', start: 8.751, end: 8.960 },
  { text: 'ten', start: 9.030, end: 9.100 },
  { text: 'or', start: 9.169, end: 9.239 },
  { text: 'fifteen', start: 9.263, end: 9.448 },
  { text: 'minutes', start: 9.518, end: 9.727 },
  { text: 'at', start: 9.762, end: 9.797 },
  { text: 'a', start: 9.866, end: 9.901 },
  { text: 'time.', start: 9.936, end: 10.383 },
  { text: 'A', start: 10.849, end: 10.889 },
  { text: 'boat', start: 10.969, end: 11.209 },
  { text: 'once', start: 11.289, end: 11.450 },
  { text: 'drifted', start: 11.530, end: 11.850 },
  { text: 'right', start: 12.010, end: 12.170 },
  { text: 'up', start: 12.250, end: 12.330 },
  { text: 'to', start: 12.410, end: 12.491 },
  { text: 'them\u2026', start: 12.611, end: 12.971 },
  { text: 'and', start: 13.159, end: 13.196 },
  { text: 'they', start: 13.270, end: 13.343 },
  { text: "didn't", start: 13.417, end: 13.564 },
  { text: 'react,', start: 13.785, end: 14.154 },
  { text: 'until', start: 14.226, end: 14.496 },
  { text: 'it', start: 14.564, end: 14.631 },
  { text: 'bumped', start: 14.699, end: 14.902 },
  { text: 'one!', start: 14.969, end: 15.347 },
  { text: 'Imagine', start: 15.529, end: 15.952 },
  { text: 'THAT', start: 16.093, end: 16.235 },
  { text: 'wake-up', start: 16.305, end: 16.587 },
  { text: 'call!', start: 16.728, end: 17.122 },
  { text: 'So', start: 17.298, end: 17.334 },
  { text: 'if', start: 17.407, end: 17.480 },
  { text: 'you', start: 17.553, end: 17.699 },
  { text: 'ever', start: 17.809, end: 17.918 },
  { text: 'see', start: 17.991, end: 18.064 },
  { text: 'a', start: 18.137, end: 18.283 },
  { text: 'forest', start: 18.429, end: 18.575 },
  { text: 'of', start: 18.648, end: 18.721 },
  { text: 'whales', start: 18.758, end: 19.013 },
  { text: 'out', start: 19.086, end: 19.232 },
  { text: 'there\u2026', start: 19.342, end: 19.816 },
  { text: "don't", start: 20.054, end: 20.183 },
  { text: 'worry,', start: 20.248, end: 20.700 },
];
