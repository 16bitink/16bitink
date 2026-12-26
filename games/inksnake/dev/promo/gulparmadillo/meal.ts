/**
 * The nine-banded armadillo's side outline about its axis, nose (0) to rump
 * (ARM_LEN), px: a long pointed face, then the front edge of the shoulder
 * shield standing far over the neck, nine bands, and the hip shield rounding
 * down to the tail. The art, the gape of the jaws and the lump in the snake
 * all read from here.
 */
type Knot = readonly [a: number, top: number, bottom: number];

const KNOTS: readonly Knot[] = [
  [0, 9, 9], [18, 17, 15], [60, 27, 23], [105, 44, 34], [148, 60, 44], [185, 72, 54], [212, 104, 64],
  [260, 158, 76], [320, 192, 82], [400, 210, 84], [480, 206, 82], [550, 176, 76], [600, 134, 66], [635, 82, 50], [654, 34, 26], [660, 3, 3],
];
export const ARM_LEN = 660;
/** Where its feet stand, below the axis. */
export const FOOT_DROP = 166;

/** The nine moving bands, from the shoulder shield back to the hip shield. */
export const BANDS = 9;
export const BAND_FROM = 312;
export const BAND_W = 20;
export const BAND_TO = BAND_FROM + BANDS * BAND_W;
/** The front edge of band k (0 at the shoulder); k = BANDS is the hip shield's edge. */
export const bandEdge = (k: number): number => BAND_FROM + k * BAND_W;

export const EAR_A = 180;
export const EYE_A = 118;
export const TAIL_A = 640;

function knot(a: number, side: 1 | 2): number {
  if (a <= 0 || a >= ARM_LEN) return 0;
  const i = KNOTS.findIndex((k) => a <= k[0]);
  const [k0, k1] = [KNOTS[i - 1]!, KNOTS[i]!];
  const s = (a - k0[0]) / (k1[0] - k0[0]);
  // Straight between knots with the corners eased: no flat steps along the dome.
  const e = 0.75 * s + 0.25 * s * s * (3 - 2 * s);
  return k0[side] + (k1[side] - k0[side]) * e;
}
export const armTop = (a: number): number => knot(a, 1);
export const armBottom = (a: number): number => knot(a, 2);

/** How far a band stands proud of the next one's edge at `a`, 0 .. 1: the ridges along the back. */
export function ridge(a: number): number {
  if (a < BAND_FROM || a > BAND_TO) return 0;
  const s = ((a - BAND_FROM) / BAND_W) % 1;
  return Math.sin(Math.PI * s) ** 0.6;
}
