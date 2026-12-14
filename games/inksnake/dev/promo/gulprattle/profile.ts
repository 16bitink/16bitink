/**
 * The sidewinder's outline, side on: half its depth at each place `a` along
 * it (world units, snout 0 to the rattle's tip SW_LEN). A pit viper's broad
 * head, far deeper at the jaw's angle than its slim neck; then a stout body
 * half again as deep as the kingsnake's (story.ts NECK_W 122); a short tail
 * tapering fast to the rattle, which runs from RATTLE_A to the tip. It lies
 * on its belly, so the lump it makes in the kingsnake is as deep above the
 * axis as below: long, not round.
 */
const KNOTS: readonly (readonly [number, number])[] = [
  [0, 4], [13, 24], [44, 40], [110, 57], [176, 75], [226, 90], [255, 79], [290, 50], [360, 55], [560, 80], [720, 90], [1000, 90], [1200, 72], [1340, 40], [1420, 17], [1500, 15],
];

export const SW_LEN = 1500;
/** Where the tail ends and the rattle begins. */
export const RATTLE_A = 1420;

/** Half the sidewinder's depth at `a` (0 outside it). */
export function swHalf(a: number): number {
  if (a <= 0 || a >= SW_LEN) return 0;
  for (let i = 1; i < KNOTS.length; i++) {
    const k1 = KNOTS[i]!;
    if (a > k1[0]) continue;
    const k0 = KNOTS[i - 1]!;
    const s = (a - k0[0]) / (k1[0] - k0[0]);
    return k0[1] + (k1[1] - k0[1]) * (1 - Math.cos(Math.PI * s)) * 0.5;
  }
  return 0;
}

/** World units per art unit of the head (swHead.ts), and where its origin sits along the snake (the snout at art x = 36). */
export const SW_ART = 6.6;
export const HEAD_A = 36 * SW_ART;
