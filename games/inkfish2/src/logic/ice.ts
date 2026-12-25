/** Ice on the water: a lid you smash from below, and a floor you slide along from above. No graphics here. */
export interface IceSheet {
  readonly from: number;
  readonly to: number;
  /** The growth size that breaks it with a dash. `SOLID` never breaks. */
  readonly need: number;
  /** It melts when this many ice stars are awake. */
  readonly thaw?: number;
}
/** Ice this hard is not for you at any size. */
export const SOLID = 9;

/** One piece of a sheet. A dash breaks the pieces around it and leaves the rest. */
export interface IceChunk { readonly x: number; readonly half: number; readonly need: number; readonly thaw?: number }
const PIECE = 2.6;
/** How far the ice stands out of the water. */
export const ICE_TOP = 0.35;
/** Thicker ice hangs deeper, so you can see how hard it is. */
export const iceDepth = (need: number): number => Math.min(1.2, 0.3 + 0.2 * need);

export const chunksOf = (sheets: readonly IceSheet[] = []): IceChunk[] =>
  sheets.flatMap(({ from, to, need, thaw }) => {
    const n = Math.max(1, Math.round((to - from) / PIECE));
    const half = (to - from) / n / 2;
    return Array.from({ length: n }, (_, i) => ({ x: from + half * (2 * i + 1), half, need, ...(thaw ? { thaw } : {}) }));
  });

/** Overlap with the edge of a piece that still lets you slip past it, as a share of your body. */
const EDGE = 0.4;
/** Whether a fish with body radius `r` at `x` is over or under this piece. */
export const touches = (c: IceChunk, x: number, r: number): boolean => Math.abs(x - c.x) < c.half + r * EDGE;
/** The deepest ice over a place, or 0 in open water. */
export const lidOver = (chunks: readonly IceChunk[], x: number, r: number): number =>
  chunks.reduce((d, c) => (touches(c, x, r) ? Math.max(d, iceDepth(c.need)) : d), 0);

/** Swimming up faster than this breaks ice you are big enough for. */
export const SMASH_UP = 7.5;
/** A landing harder than this goes through it from above. */
export const SMASH_DOWN = 8;
/** Height of a sliding fish over the water. */
export const restOn = (r: number): number => ICE_TOP + r * 0.75;

const PUSH = 7;
const SLOWEST = 3;
const FASTEST = 9;
/** What each Slick belly adds to the top speed. */
const SLICK = 3;
/** Ice barely slows you, and never stops you: you always reach the water again. */
export function slide(v: number, wish: number, dir: number, slick: number, dt: number): number {
  const top = FASTEST + SLICK * slick;
  const next = v + (Math.abs(wish) > 1 ? Math.sign(wish) : 0) * PUSH * (1 + slick * 0.5) * dt;
  const way = Math.sign(next) || dir || 1;
  // Speed from a leap wears off softly; it is not cut.
  const most = Math.max(top, Math.abs(v) - 6 * dt);
  return way * Math.min(most, Math.abs(wish) > 1 && Math.sign(wish) !== way ? Math.abs(next) : Math.max(SLOWEST, Math.abs(next)));
}
/** A Dash on the ice is a hop. */
export const iceHop = (slick: number): number => 7 + slick * 1.5;
/** How fast you must land to crash through. Your own hop along the ice never does it, however high the cards make it. */
export const smashDown = (sliding: number, slick: number): number => (sliding > 0 ? Math.max(SMASH_DOWN, iceHop(slick) + 1) : SMASH_DOWN);
