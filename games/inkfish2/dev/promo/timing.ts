/** Small time helpers. A promo is a pure function of the loop time, so every frame can be drawn on its own. */
export const VIDEO = { width: 1080, height: 1920, fps: 30 } as const;

/** One promo short: a seamless loop that record.mjs steps through frame by frame. */
export interface Short {
  readonly loopSeconds: number;
  draw(seconds: number): void;
  /** The soundtrack as WAV. It loops like the picture. */
  audio(): Promise<Blob>;
}

export const clamp01 = (u: number): number => Math.max(0, Math.min(1, u));
export const smooth = (u: number): number => {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
};
/** 0 to 1 between two moments, smoothly. */
export const ramp = (t: number, from: number, to: number): number => smooth((t - from) / (to - from));
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** Fades in from `from`, holds, and is gone at `to`. */
export const window01 = (t: number, from: number, to: number, fade: number): number => Math.min(ramp(t, from, from + fade), 1 - ramp(t, to - fade, to));
/** The loop time for any time, also before 0. */
export const wrap = (t: number, loop: number): number => ((t % loop) + loop) % loop;

export type Key = readonly [t: number, value: number];
/**
 * A smooth curve through keys in time order. Its speed at a key comes from the neighbours but never overshoots them
 * (monotone cubic), so a held value stays held. Flat before the first and after the last key.
 */
export function track(keys: readonly Key[], t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  const i = keys.findIndex(([at]) => at > t) - 1;
  const slope = (k: number): number => (keys[k + 1]![1] - keys[k]![1]) / (keys[k + 1]![0] - keys[k]![0]);
  const rate = (k: number): number => {
    if (k === 0 || k === last) return slope(Math.min(k, last - 1));
    const [a, b] = [slope(k - 1), slope(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [[t0, v0], [t1, v1]] = [keys[i]!, keys[i + 1]!];
  const h = t1 - t0;
  const s = (t - t0) / h;
  const [s2, s3] = [s * s, s * s * s];
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * h * rate(i) + (3 * s2 - 2 * s3) * v1 + (s3 - s2) * h * rate(i + 1);
}
