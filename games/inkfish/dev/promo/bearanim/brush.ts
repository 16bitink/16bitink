import { inkLine } from '../pelican/art/ink';
import { dab, path, softLine } from '../seal/art/paint';
import type { Pt } from './geom';

/**
 * The few brush helpers the code-drawn faces use (the bear's eyes, brows, mouth and glasses; the fish's face):
 * the bodies themselves are painted cut-out parts now (parts.ts), so the old fur brushwork is gone.
 */

export const FUR = {
  base: '#93552d', hi: '#c27f48', lo: '#5c2f18', deep: '#3e1f0f',
  cream: '#f3d6a6', creamLo: '#d9ad79', nose: '#211a19', mouth: '#5b1a18', tongue: '#ea8c8a',
} as const;

/** Fills a shape. */
export function fill(ctx: CanvasRenderingContext2D, shape: readonly Pt[], style: string | CanvasGradient, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = style;
  path(ctx, shape);
  ctx.fill();
  ctx.restore();
}

/** Runs `paint` clipped to a shape. */
export function clipped(ctx: CanvasRenderingContext2D, shape: readonly Pt[], paint: () => void): void {
  ctx.save();
  path(ctx, shape);
  ctx.clip();
  paint();
  ctx.restore();
}

export { softLine, dab, inkLine };
