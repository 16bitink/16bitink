import type { Pt } from '../../../../src/art/pen';
import { unitPx } from '../../pelican/art/ink';

/**
 * A soft, banding-free airbrushed line: one stroke blurred in screen pixels.
 * Stacked strokes (../../seal/art/paint.ts `softLine`) show their steps when
 * the camera is very close (the 6x stare); this stays smooth at any zoom.
 */
export function haze(ctx: CanvasRenderingContext2D, pts: readonly Pt[], width: number, colour: string, alpha: number): void {
  if (pts.length < 2) return;
  const px = unitPx(ctx);
  ctx.save();
  ctx.filter = `blur(${Math.max(0.6, width / (3.2 * px)).toFixed(1)}px)`;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width * 0.55;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}
