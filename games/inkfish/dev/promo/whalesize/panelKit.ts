import { INK, PAPER } from '../../../src/art/pen';
import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawCard, drawText, INK_ON_PAPER } from '../swallowyou/text';
import type { TextInk } from '../captions';
import { verdictInk } from './hud';
import type { Verdict } from './ladder';

/** The shared bits of the left-side cards (panels.ts, panelsLate.ts). */

export const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
export const fadeAt = (t: number, at: number, s = 0.3): number => ease((t - at) / s);

/** A card's box on the frame. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The left card: 560 x 595 at (60, 330), under the locked cards, sliding in from the left. */
export const CARD: Box = { x: 60, y: 330, w: 560, h: 595 };

export interface CardFrame {
  /** The card's centre line and its top. */
  readonly x: number;
  readonly y: number;
  /** Where it sits, slid (the clip follows it). */
  readonly box: Box;
}

/** A card with its title; the left card by default, or `box` (cards that must keep you and the step's whale clear). It slides in from its nearer side. */
export function card(ctx: CanvasRenderingContext2D, a: number, title: string, fill = PAPER, box: Box = CARD, titleInk: TextInk = INK_ON_PAPER): CardFrame {
  const slide = (1 - a) * (box.x + box.w / 2 < 960 ? -80 : 80);
  drawCard(ctx, box.x + slide, box.y, box.w, box.h, a * 0.95, fill);
  drawText(ctx, title, { x: box.x + box.w / 2 + slide, y: box.y + 50, size: 40, maxWidth: box.w - 40 }, 700, a, titleInk);
  return { x: box.x + box.w / 2 + slide, y: box.y, box: { ...box, x: box.x + slide } };
}

/** A line of ink text on the card. */
export function line(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, alpha: number, weight: 500 | 700 = 700, maxWidth = CARD.w - 50): void {
  drawText(ctx, text, { x, y, size, maxWidth }, weight, alpha, INK_ON_PAPER);
}

export function stamp(ctx: CanvasRenderingContext2D, v: Verdict, x: number, y: number, t: number, at: number, alpha: number, size = 28): void {
  drawStamp(ctx, v, verdictInk(v), x, y, size, t, at, alpha, -0.06);
}

/** Clips to the card while `draw` runs (big animals hang off it). */
export function clipped(ctx: CanvasRenderingContext2D, f: CardFrame, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.box.x + 6, f.box.y + 6, f.box.w - 12, f.box.h - 12);
  ctx.clip();
  draw();
  ctx.restore();
}

/** An ink pen line through points. */
export function pen(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], width: number, colour = INK, alpha = 1, dash?: readonly number[]): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash([...dash]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

/** A filled shape through points, inked. */
export function blob(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], fill: string, alpha = 1, width = 4): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A needle dial from `lo` to `hi`, the needle at `v`. */
export function dial(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, lo: number, hi: number, v: number, ticks: readonly (readonly [number, string])[], a: number, onInk = false): void {
  const ang = (x: number): number => Math.PI + (Math.PI * (x - lo)) / (hi - lo);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.lineWidth = 8;
  ctx.strokeStyle = onInk ? PAPER : INK;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const [x, label] of ticks) {
    const p = ang(x);
    drawText(ctx, label, { x: cx + Math.cos(p) * (r + 34), y: cy + Math.sin(p) * (r + 34), size: 26, maxWidth: 160 }, 700, a, onInk ? undefined : INK_ON_PAPER);
  }
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#d8312b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const p = ang(Math.max(lo, Math.min(hi, v)));
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(p) * r * 0.9, cy + Math.sin(p) * r * 0.9);
  ctx.stroke();
  ctx.fillStyle = onInk ? PAPER : INK;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
