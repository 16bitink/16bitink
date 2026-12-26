import type { Pt } from '../../../../src/art/pen';
import { mix, type Stops, taper } from '../../seal/art/paint';
import { feather } from '../../pigeons/art/feather';
import { mixN } from './brushes';

/** A beating wing seen from the side, feather by feather (the white-eye's and the mallard's). */

export interface WingLook {
  readonly root: Pt;
  /** Whole length, shoulder to tip, spread. */
  readonly span: number;
  /** Width of the inner wing. */
  readonly chord: number;
  /** -1 right down .. 1 right up. */
  readonly lift: number;
  readonly primary: Stops;
  readonly secondary: Stops;
  readonly covert: string;
  readonly covertTip: string;
  /** One screen px in the units drawn in. */
  readonly px: number;
  readonly far?: boolean;
}

const BACK = -Math.PI;

export function paintWing(ctx: CanvasRenderingContext2D, w: WingLook): void {
  const up = w.lift;
  const arm = BACK + up * (Math.PI - 1.72);
  // Foreshortened as it swings past the side.
  const len = w.span * (0.62 + 0.38 * Math.abs(up));
  const wrist = { x: w.root.x + Math.cos(arm) * len * 0.4 + len * 0.1, y: w.root.y + Math.sin(arm) * len * 0.4 };
  const at = (u: number): Pt => ({ x: mixN(w.root.x, wrist.x, u), y: mixN(w.root.y, wrist.y, u) });
  const dir = (v: number): number => mixN(BACK - 0.25 * up, arm, v);
  const put = (from: Pt, a: number, l: number, wide: number, stops: Stops): void => feather(ctx, from, { x: from.x + Math.cos(a) * l, y: from.y + Math.sin(a) * l }, wide, stops, w.px);
  ctx.save();
  const secs = 9;
  for (let i = 0; i < secs; i++) {
    const u = i / (secs - 1);
    put(at(0.02 + 0.95 * u), dir(0.05 + 0.4 * u), w.chord * (0.92 + 0.14 * u), w.chord * 0.27, w.secondary);
  }
  const prims = 10;
  for (let i = 0; i < prims; i++) {
    const u = i / (prims - 1);
    put(wrist, dir(0.5 + 0.56 * u), len * (0.46 + 0.17 * Math.sin(Math.PI * (0.15 + 0.62 * u))), w.span * 0.078, w.primary);
  }
  for (let row = 2; row >= 0; row--) {
    const n = 9 - row;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.4) / n;
      put(at(u), dir(0.12 + 0.5 * u), w.chord * (0.2 + 0.18 * row), w.chord * (0.17 + 0.02 * row), [[0, w.covert], [0.7, w.covert], [1, w.covertTip]]);
    }
  }
  // The bony front edge, lit.
  taper(ctx, [w.root, at(0.5), wrist, { x: wrist.x + Math.cos(arm) * len * 0.2, y: wrist.y + Math.sin(arm) * len * 0.2 }], w.chord * 0.17, w.chord * 0.05, w.covert, 1);
  taper(ctx, [w.root, at(0.5), wrist], w.chord * 0.05, w.chord * 0.02, '#ffffff', 0.35);
  ctx.restore();
}

/** The same stops, dimmed towards a shade (the far wing). */
export const shaded = (stops: readonly (readonly [number, string])[], by: string, u: number): Stops => stops.map(([a, c]) => [a, mix(c, by, u)] as const);
