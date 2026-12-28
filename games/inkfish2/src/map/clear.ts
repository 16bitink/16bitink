/** Where the chosen pearl stands on the screen: clear of the title and its cards, and above the card with the button. Plain numbers, so a test can check them. */
export interface Room {
  readonly wide: number;
  readonly high: number;
  /** The right and the lower end of what lies at the top left. */
  readonly head: { readonly right: number; readonly bottom: number };
  /** The upper end of the card at the bottom. */
  readonly floor: number;
}
/** A pearl with your fish over it needs so much, in pixels. */
const OVER = 78;
const BELOW = 38;
const BESIDE = 60;

/** How far to move it from the middle and from its usual height `y`. */
export function clearOf({ wide, high, head, floor }: Room, y: number): { readonly x: number; readonly y: number } {
  if (head.right + BESIDE <= wide / 2 || !high) return { x: 0, y: 0 };
  if (floor - head.bottom >= OVER + BELOW) return { x: 0, y: Math.max(0, head.bottom + OVER - y) };
  return { x: Math.max(0, (head.right + wide) / 2 - wide / 2), y: 0 };
}
