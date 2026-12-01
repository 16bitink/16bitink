import { INK } from '../../../src/art/palette';
import type { Pt } from '../sprites';

/**
 * The corner of the mouth round the egg, as ../gulpturtle/lip.ts in the
 * egg-eater's colours: a concave lip from the lower jaw's line to the
 * upper's, the stretched skin behind it, a pale lip with a dark gum edge,
 * and its soft shade on the egg going in.
 */

/** A quadratic curve from `a` to `b`, pulled to `c`. */
export function lipCurve(a: Pt, c: Pt, b: Pt, n = 24): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
}

function stroke(ctx: CanvasRenderingContext2D, pts: readonly Pt[], width: number, colour: string, dx = 0, dy = 0): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + dx, p.y + dy) : ctx.lineTo(p.x + dx, p.y + dy)));
  ctx.stroke();
}

/** The shade the lip throws on what goes in past it: one soft blurred band, drawn before the skin, which covers its back half. */
export function drawLipShade(ctx: CanvasRenderingContext2D, curve: readonly Pt[], zoom: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.filter = `blur(${Math.max(1, 26 * zoom)}px)`;
  stroke(ctx, curve, 90 * zoom, `rgba(52,30,14,${0.42 * alpha})`);
  ctx.restore();
}

/** The lip itself, over the skin's edge; `fwd` is the unit way out of the mouth. */
export function drawLip(ctx: CanvasRenderingContext2D, curve: readonly Pt[], fwd: Pt, zoom: number, alpha: number): void {
  if (alpha <= 0) return;
  const at = (k: number): readonly [number, number] => [fwd.x * k * zoom, fwd.y * k * zoom];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  // The skin rolls over into the lip: a crease and a lit fold behind it.
  stroke(ctx, curve, 26 * zoom, 'rgba(40,30,20,0.28)', ...at(-14));
  stroke(ctx, curve, 7 * zoom, 'rgba(250,244,226,0.6)', ...at(-17));
  stroke(ctx, curve, 20 * zoom, INK, ...at(0));
  stroke(ctx, curve, 13 * zoom, '#d9cdb2', ...at(-1));
  stroke(ctx, curve, 5 * zoom, '#4a3a3c', ...at(2.5));
  ctx.restore();
}
