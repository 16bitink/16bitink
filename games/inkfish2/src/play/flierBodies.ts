/** How thick each flying animal is: the half width of its body from nose to tail, read from its picture. Parts of the picture, 0 to 1. */
export type Station = readonly [along: number, half: number];
export interface FlierBody {
  readonly body: readonly Station[];
  /** Wings beat; a frill ripples from front to back. */
  readonly move: 'beat' | 'ripple';
  /** Height of the body against its width. */
  readonly tall: number;
}

export const FLIER_BODIES = {
  ray: { move: 'beat', tall: 0.75, body: [[0.028, 0.004], [0.045, 0.024], [0.075, 0.045], [0.11, 0.066], [0.16, 0.078], [0.22, 0.09], [0.28, 0.092], [0.34, 0.08], [0.4, 0.056], [0.46, 0.032], [0.54, 0.018], [0.65, 0.012], [0.85, 0.006]] },
  frillwing: { move: 'ripple', tall: 0.95, body: [[0.01, 0.006], [0.025, 0.036], [0.05, 0.054], [0.09, 0.064], [0.105, 0.08], [0.125, 0.088], [0.15, 0.084], [0.19, 0.087], [0.28, 0.098], [0.38, 0.104], [0.48, 0.1], [0.58, 0.086], [0.68, 0.062], [0.77, 0.034], [0.83, 0.02], [0.87, 0.012]] },
  frostwing: { move: 'beat', tall: 0.9, body: [[0.222, 0.004], [0.24, 0.022], [0.265, 0.042], [0.3, 0.058], [0.35, 0.07], [0.4, 0.074], [0.45, 0.06], [0.5, 0.036], [0.56, 0.018], [0.63, 0.01]] },
  skyspear: { move: 'beat', tall: 0.95, body: [[0.22, 0.002], [0.28, 0.01], [0.33, 0.022], [0.37, 0.03], [0.42, 0.034], [0.47, 0.048], [0.54, 0.054], [0.6, 0.05], [0.65, 0.036], [0.7, 0.022], [0.77, 0.01]] },
  cloakjaw: { move: 'beat', tall: 0.7, body: [[0.25, 0.006], [0.256, 0.04], [0.268, 0.074], [0.3, 0.098], [0.34, 0.094], [0.38, 0.08], [0.44, 0.062], [0.5, 0.036], [0.55, 0.016], [0.65, 0.008], [0.79, 0.006]] },
  skimmer: { move: 'beat', tall: 0.9, body: [[0.226, 0.02], [0.24, 0.036], [0.29, 0.034], [0.34, 0.03], [0.375, 0.036], [0.42, 0.034], [0.46, 0.046], [0.51, 0.042], [0.56, 0.026], [0.62, 0.015], [0.69, 0.008]] },
  kitefin: { move: 'beat', tall: 0.85, body: [[0.086, 0.006], [0.1, 0.034], [0.13, 0.047], [0.18, 0.058], [0.25, 0.07], [0.35, 0.08], [0.45, 0.07], [0.52, 0.052], [0.58, 0.02], [0.65, 0.008], [0.85, 0.006]] },
  stonewing: { move: 'beat', tall: 0.9, body: [[0.225, 0.004], [0.25, 0.014], [0.28, 0.026], [0.31, 0.034], [0.34, 0.026], [0.37, 0.04], [0.42, 0.042], [0.48, 0.036], [0.54, 0.028], [0.6, 0.02], [0.68, 0.014], [0.76, 0.006]] },
} as const satisfies Record<string, FlierBody>;
export type FlierName = keyof typeof FLIER_BODIES;

/** Half width of the body at a place along the picture. 0 in front of the nose and behind the tail. */
export function halfAt(body: readonly Station[], at: number): number {
  const next = body.findIndex(([along]) => along >= at);
  if (next < 0) return 0;
  const [b, wide] = body[next]!;
  if (next === 0) return at === b ? wide : 0;
  const [a, from] = body[next - 1]!;
  return from + ((wide - from) * (at - a)) / (b - a);
}
