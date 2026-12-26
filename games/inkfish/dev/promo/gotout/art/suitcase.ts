import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine } from '../../pelican/art/ink';
import { boilOf, hatch, oval, rod, washed } from './wash';

/** A travelling case on wheels, its bottom at (x, y), its handle reaching to `hand`. */
export function drawCase(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, hand: Pt, t: number): void {
  const boil = boilOf(t);
  rod(ctx, [{ x, y: y - s * 1.1 }, hand], s * 0.08, '#8d99a0', 2);
  const box = [{ x: x - s * 0.72, y: y - s * 1.12 }, { x: x + s * 0.72, y: y - s * 1.12 }, { x: x + s * 0.72, y: y - s * 0.12 }, { x: x - s * 0.72, y: y - s * 0.12 }];
  washed(ctx, box, [[0, '#ef8a5a'], [0.5, '#d4532f'], [1, '#8c2f1c']], 4.5, boil, () => {
    hatch(ctx, box, 0.7, 9, 0.22, 3);
    for (const d of [-0.42, 0.42]) fillShape(ctx, [{ x: x + d * s - s * 0.07, y: y - s * 1.2 }, { x: x + d * s + s * 0.07, y: y - s * 1.2 }, { x: x + d * s + s * 0.07, y }, { x: x + d * s - s * 0.07, y }], '#5c2412', 0.85);
    fillShape(ctx, oval(x, y - s * 0.62, s * 0.2, s * 0.2, 0.3, 18), '#fff2b8');
    inkLine(ctx, oval(x, y - s * 0.62, s * 0.2, s * 0.2, 0.3, 18), 2, 0.8, boil, true);
  });
  for (const d of [-0.5, 0.5]) washed(ctx, oval(x + d * s, y - s * 0.08, s * 0.13, s * 0.13, 0, 16), [[0, '#77858d'], [1, '#22292e']], 3, boil);
}
