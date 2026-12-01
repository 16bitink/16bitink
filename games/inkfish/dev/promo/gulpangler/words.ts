import type { Caption } from '../lure/story';

/**
 * Captions; a "\n" breaks a line. "fits or not?" is the comment test (variant
 * B): on screen from frame 1, fading in just before the loop point so the seam
 * doesn't show. "there was a light…" riffs on the meme ("there is a light,
 * anglerfish") while the swallowed light glows in the belly.
 */
export const CAPTIONS: readonly Caption[] = [
  { text: 'fits or not?', y: 330, size: 104, from: -0.4, to: 1.3 },
  { text: 'how did THAT fit', y: 390, size: 124, from: 5.0, to: 6.65 },
  { text: 'there was a light…', y: 390, size: 110, from: 6.8, to: 8.35 },
  { text: 'dinner is served…\nagain', y: 340, size: 104, from: 9.0, to: 11.25 },
];
