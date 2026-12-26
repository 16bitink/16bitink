import type { Pt } from '../fitsornot/fang';
import { curveAt, VIDEO, type Key } from '../short';

/**
 * The close camera, on top of the pan down to the reef (story.ts, camAt): it
 * comes in with the dive, pushes in on the hidden eyes, pulls back for the
 * charge, punches in on Fang's sausage lips at "NOPE.", then eases to a
 * two-shot of Fang and the lounging clownfish, and is back at frame 1's
 * framing for the grip. Captions and tags stay fixed on the screen.
 */
export interface View {
  readonly zoom: number;
  /** The point of the scene (px, as at zoom 1) shown at the middle of the frame. */
  readonly x: number;
  readonly y: number;
}

/** [t, zoom, x, y]: eased between, still at each. */
const SHOTS: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 540, 960], [1.95, 1, 540, 960],
  // In with the dive: Fang's head and the anemone across the frame.
  [2.8, 1.4, 560, 780], [2.95, 1.4, 560, 780],
  // The hidden eyes.
  [3.4, 1.85, 712, 930], [3.55, 1.88, 714, 932],
  [3.8, 1.4, 556, 790], [4.0, 1.48, 565, 800], [4.66, 1.52, 565, 800],
  // "NOPE.": his face and lips.
  [5.04, 2.32, 336, 702], [5.92, 2.42, 336, 702],
  [6.45, 1.4, 566, 772], [7.6, 1.4, 566, 772],
  [8.1, 1.35, 585, 762], [11.75, 1.38, 585, 762],
  [12.85, 1, 540, 960], [13.5, 1, 540, 960],
];
const track = (i: 1 | 2 | 3): readonly Key[] => SHOTS.map((s) => ({ t: s[0], at: s[i], rate: 0 }));
const [ZOOM, X, Y] = [track(1), track(2), track(3)];

const within = (v: number, size: number, zoom: number): number => Math.min(size - size / (2 * zoom), Math.max(size / (2 * zoom), v));

/** The framing at `t`, never looking past the drawn frame's edges. */
export function viewAt(t: number): View {
  const zoom = Math.max(1, curveAt(ZOOM, t).at);
  return { zoom, x: within(curveAt(X, t).at, VIDEO.width, zoom), y: within(curveAt(Y, t).at, VIDEO.height, zoom) };
}

/** A point of the scene on screen. */
export const throughView = (v: View, p: Pt): Pt => ({ x: (p.x - v.x) * v.zoom + VIDEO.width / 2, y: (p.y - v.y) * v.zoom + VIDEO.height / 2 });

export function enterView(ctx: CanvasRenderingContext2D, v: View): void {
  ctx.translate(VIDEO.width / 2, VIDEO.height / 2);
  ctx.scale(v.zoom, v.zoom);
  ctx.translate(-v.x, -v.y);
}
