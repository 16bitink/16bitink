/** Hunters of the open sea also hunt each other's neighbours, not only you. Plain numbers, so a test can check them. */
/** A hunter looks for a meal in this range, and gives up after this many seconds. */
export const LOOKS = 9;
export const PATIENCE = 6;
/** Seconds until it is hungry again: after a meal, and after a chase for nothing. */
export const FED = 22;
export const MISSED = 7;
/** After a meal it leaves you alone for this long, and so does a frightened one. */
export const CONTENT = 6;
export const FRIGHT = 4;
/** Busy with its own meal, it notices you only from this share of the usual distance. */
export const BUSY = 0.5;
/** A little faster than a small fish darts. The darts are short, so it often gets there. */
export const CHASE = 4;
/** It never goes this far from its home, or a hunter could turn up anywhere. */
export const LEASH = 13;
/** A small fish that takes fright warns the others this near. */
export const ALARM = 3;

export interface Eater { readonly x: number; readonly y: number; readonly size: number }
/** Big enough to be worth it, small enough to swallow. */
export const isMealFor = (hunter: number, prey: number): boolean => prey <= hunter * 0.82 && prey >= hunter * 0.12;
/** The nearest small fish this hunter would go for, or none. */
export function quarryOf<F extends Eater>(h: Eater, fish: readonly F[]): F | undefined {
  let best: F | undefined;
  let near = LOOKS;
  for (const f of fish) {
    const d = Math.hypot(f.x - h.x, f.y - h.y);
    if (d < near && isMealFor(h.size, f.size)) [best, near] = [f, d];
  }
  return best;
}
/** A hunter this close makes small fish dart away. The one it is after sees it from farther. */
export const scares = (gap: number, size: number, after: boolean): boolean => gap < (after ? 2.6 : 1.2) + size * 1.6;
