import { drawText } from '../../swallowyou/text';
import type { AnimalId, AnimalPose } from '../art/animal';
import { animals } from '../art/roster';
import { drawWater, TINTS, type Tint } from '../sea';
import { ease, INK_ON_PAPER, PAPER_ON_INK, stamp, textWidth, type Box } from '../ui';
import { drawCard } from '../../swallowyou/text';
import type { Verdict } from '../ladder';

/** What every cut-in shares: its time window, the water, a quick way to draw an animal, captions with a stamp. */

export interface Scene {
  readonly from: number;
  readonly to: number;
  readonly draw: (ctx: CanvasRenderingContext2D, t: number) => void;
}

export const W = 1920;
export const H = 1080;

export const sea = (ctx: CanvasRenderingContext2D, tint: Tint, t: number, top = 0): void => drawWater(ctx, TINTS[tint], t, t * 20, top);

export function animal(ctx: CanvasRenderingContext2D, id: AnimalId, pose: AnimalPose): void {
  animals()[id].draw(ctx, pose);
}

/** A caption line centred at (x, y) with its stamp thumping on beside it (left of it when `stampLeft`). */
export function caption(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, a: number, t: number, at: number, v?: Verdict, size = 44, maxWidth = 1500): void {
  if (a <= 0) return;
  drawText(ctx, text, { x, y, size, maxWidth }, 700, a, PAPER_ON_INK);
  if (!v) return;
  const w = textWidth(ctx, text, size, 700, maxWidth);
  stamp(ctx, v, x + w / 2 + 40 + v.length * 8, y + 2, t, at + 0.35, a);
}

/** A paper card with centred ink lines (title first), sliding in. */
export function noteCard(ctx: CanvasRenderingContext2D, box: Box, a: number, lines: readonly string[], size = 40): void {
  if (a <= 0) return;
  const slide = (1 - ease(a)) * 60;
  drawCard(ctx, box.x, box.y + slide, box.w, box.h, a * 0.95);
  lines.forEach((ln, k) => drawText(ctx, ln, { x: box.x + box.w / 2, y: box.y + slide + 50 + k * (size + 16), size: k === 0 ? size : size * 0.8, maxWidth: box.w - 40 }, k === 0 ? 700 : 500, a, INK_ON_PAPER));
}

/** 0..1 through [a, b], eased. */
export const along = (t: number, a: number, b: number): number => ease((t - a) / (b - a));
