/** How it looks when a fish reaches a new size: a flash, a ring of light and a cloud of rising bubbles. */
import type { Fish } from '../engine/fish';
import type { Place } from '../engine/place';

const BUBBLES = 34;
const between = (a: number, b: number): number => a + Math.random() * (b - a);

/** Call it once the fish has its new size. */
export function bloom(place: Place, f: Fish, color: string): void {
  const { x, y } = f.root.position;
  f.chomp = f.flash = 1;
  place.ring(x, y, color, 4 + f.size * 3.4);
  place.burst(x, y, color, 46, 7, 1.2);
  for (let i = 0; i < BUBBLES; i++) {
    const a = Math.random() * 6.28;
    const r = f.size * between(0.4, 1.5);
    place.spark(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.5, Math.cos(a) * 1.6, between(0.4, 2), '#dff8ff', between(0.12, 0.34), between(0.9, 1.7), 2.6);
  }
}
