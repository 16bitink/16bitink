import type { Caption } from './story';

/**
 * The captions; a "\n" breaks a line. "fits or not?" is up from frame 1 and
 * comes back before the loop point. The fact: puffins beat their wings up to
 * 400 times a minute and fly about 55 mph (88 km/h) (National Geographic,
 * Ocean Conservancy, Isles of Scilly Wildlife Trust).
 */
export const CAPTIONS: readonly Caption[] = [
  { text: 'fits or not?', y: 340, size: 124, from: -1.3, to: 1.9 },
  { text: 'how did THAT fit', y: 390, size: 124, from: 9.2, to: 12.6 },
  { text: 'puffins flap up to 400 times\na minute: fast enough to fly\n55 mph (88 km/h)', y: 330, size: 92, from: 13.2, to: 19.4 },
];
