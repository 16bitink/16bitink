/** The pen of each guide cover frame (scenes/guide/cover.ts draws them); pure, so tests can read it. */

/** How one cover frame is inked: its colour, rules, and trimmings. */
export interface CoverStyle {
  readonly color: number;
  readonly rules: number;
  /** Short rope ticks along the rules. */
  readonly rope: boolean;
  /** Little wave scallops hung on the top and bottom rules. */
  readonly waves: boolean;
  /** A star in every corner. */
  readonly stars: boolean;
  /** Dots between the rules. */
  readonly dots: boolean;
}

/** Frames 1 to 6, for 3, 7, 14, 30, 50 and 100 days played. */
const STYLES: readonly CoverStyle[] = [
  { color: 0x1f3f8a, rules: 1, rope: false, waves: false, stars: false, dots: false },
  { color: 0x1f3f8a, rules: 2, rope: false, waves: false, stars: false, dots: false },
  { color: 0x2f7a3a, rules: 2, rope: true, waves: false, stars: false, dots: false },
  { color: 0x2f7a3a, rules: 2, rope: true, waves: true, stars: false, dots: false },
  { color: 0xa3342b, rules: 2, rope: true, waves: true, stars: true, dots: false },
  { color: 0xb8862b, rules: 3, rope: true, waves: true, stars: true, dots: true },
];

/** The style for a cover frame (1..6), or null for the plain cover (0). */
export const coverStyle = (frame: number): CoverStyle | null => STYLES[frame - 1] ?? null;

