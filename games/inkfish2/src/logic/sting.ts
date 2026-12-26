/** Stinging jellyfish: whoever touches one cannot move for a moment, you or the hunter behind you. */
export const STUN_YOU = 1.1;
export const STUN_HUNTER = 5;
/** After a sting it is dark and harmless this long. */
export const SPENT = 6;
/** Your strength to swim while you are stunned. */
export const LIMP = 0.12;
/** The ribbons that sting hang this far below the bell, for a jellyfish of size 1. */
const HANG = 1.7;
const WIDE = 0.8;

/** Whether a round body of radius `r` at (dx, dy) from the bell touches the bell or its ribbons. */
export function stings(dx: number, dy: number, size: number, r: number): boolean {
  const along = Math.max(-HANG * size, Math.min(0, dy));
  return Math.hypot(dx, dy - along) < WIDE * size + r;
}
/** How bright it is, 0.15 to 1, with this many seconds of rest left. It lights up again just before it can sting. */
export const glowAfter = (spent: number): number => 0.15 + 0.85 * Math.max(0, 1 - spent);
