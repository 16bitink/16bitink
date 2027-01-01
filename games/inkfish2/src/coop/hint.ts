/** A place somebody should be at, and what to do there. No graphics here. */
import type { Spot } from './light';

export interface Hint extends Spot { readonly text: string; }
export interface TeamHint extends Hint { /** Somebody is there, and whether that is you. */ readonly taken: boolean; readonly yours: boolean; /** Words only: what it points at swims about. */ readonly bare?: boolean }
/** Radius of a sign's bubbles. */
export const HINT_WIDE = 1.5;
/** So far from the sides of the screen, and from its top and bottom, where the buttons are. */
const [SIDE, ENDS] = [96, 120];

/** Where the words of a sign go on the screen, in pixels. `turn` is the way its arrow points, when the place itself is out of the picture. */
export function edgeOf(x: number, y: number, wide: number, high: number): { readonly x: number; readonly y: number; readonly turn?: number } {
  const ends = Math.min(ENDS, high / 4);
  if (x > 0 && x < wide && y > 0 && y < high) return { x, y };
  const to = { x: Math.max(SIDE, Math.min(wide - SIDE, x)), y: Math.max(ends, Math.min(high - ends, y)) };
  return { ...to, turn: Math.atan2(y - to.y, x - to.x) };
}
