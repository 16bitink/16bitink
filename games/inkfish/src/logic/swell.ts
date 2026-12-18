import { rangeOf, type Rng } from './rng';

/** Winter Swell: the current flips side every 8-12 s, easing over 1.5 s. */
export const SWELL = { holdMin: 8, holdMax: 12, easeSeconds: 1.5 } as const;

const smooth = (k: number): number => k * k * (3 - 2 * k);

/**
 * The flips of a swelling current, from one seeded stream: the first flip
 * begins 8-12 s in, each next one 8-12 s after the last began. `factor` is
 * the share of the current's strength and side at a time: 1 (its own side)
 * to -1 (the other), passing through 0 mid-flip. Pure in `seconds`.
 */
export class Swell {
  private readonly starts: number[] = [];
  private horizon = 0;

  constructor(private readonly rng: Rng, private readonly side: 1 | -1 = 1) {}

  /** When each flip begins, in order, for as long as the clock has gone. */
  flipsBy(seconds: number): readonly number[] {
    while (this.horizon <= seconds + SWELL.easeSeconds) {
      this.horizon += rangeOf(this.rng, SWELL.holdMin, SWELL.holdMax);
      this.starts.push(this.horizon);
    }
    return this.starts.filter((s) => s <= seconds + SWELL.easeSeconds);
  }

  factor(seconds: number): number {
    let side: number = this.side;
    for (const at of this.flipsBy(seconds)) {
      if (seconds < at) break;
      const k = (seconds - at) / SWELL.easeSeconds;
      if (k < 1) return side * (1 - 2 * smooth(k));
      side = -side;
    }
    return side;
  }
}
