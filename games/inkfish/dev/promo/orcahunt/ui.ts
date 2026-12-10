import { INK, PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, type TextInk } from '../captions';
import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawCard, drawText, fitSize, INK_ON_PAPER, PAPER_ON_INK, RED, YELLOW, YELLOW_ON_INK } from '../swallowyou/text';
import type { Verdict } from './ladder';

/** The shared readout pieces: easing, the stamp inks, one-line tags with a stamp, cards, map chips. */

export const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
/** 0 → 1 over `s` from a, held, 1 → 0 over `s` ending at b. */
export const win = (t: number, a: number, b: number, s = 0.3): number => ease((t - a) / s) * (1 - ease((t - b + s) / s));

export const GREEN = '#7fe38c';
export const GREEN_ON_INK: TextInk = { fill: GREEN, halo: '#06140a' };
export const RED_ON_INK: TextInk = { fill: '#ff6a5c', halo: '#1a0604' };
export { INK, PAPER, PAPER_ON_INK, YELLOW, YELLOW_ON_INK, INK_ON_PAPER, RED };

export function verdictInk(v: Verdict): string {
  switch (v) {
    case 'MEASURED': return YELLOW;
    case 'ESTIMATED': return '#f2ead7';
    case 'REPORTED': return '#9fd8ff';
    case 'DEBATED':
    case 'UNPROVEN': return '#ffb347';
    default: return '#ff6a5c';
  }
}

/** A stamp that thumps on at `at`. */
export function stamp(ctx: CanvasRenderingContext2D, v: Verdict, x: number, y: number, t: number, at: number, alpha: number, size = 26, rot = -0.06): void {
  drawStamp(ctx, v, verdictInk(v), x, y, size, t, at, alpha, rot);
}

/** The width `text` takes at `size` (shrunk to `maxWidth`). */
export function textWidth(ctx: CanvasRenderingContext2D, text: string, size: number, weight: 500 | 700, maxWidth: number): number {
  const s = fitSize(ctx, text, size, weight, maxWidth);
  ctx.save();
  ctx.font = `${weight} ${s}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

/** Where a one-line tag goes: the right band's rows (R1–R3) or the left rows under the step's name (L1–L3). */
export type Place = 'R1' | 'R2' | 'R3' | 'L1' | 'L2' | 'L3';
const PLACES: Readonly<Record<Place, { readonly x: number; readonly y: number; readonly max: number }>> = {
  R1: { x: 1040, y: 150, max: 820 },
  R2: { x: 1040, y: 218, max: 820 },
  R3: { x: 1040, y: 286, max: 820 },
  L1: { x: 40, y: 200, max: 760 },
  L2: { x: 40, y: 262, max: 760 },
  L3: { x: 40, y: 324, max: 760 },
};

/** A line of text at a place, left-aligned, with its stamp thumping on after it (before it, if there's no room). */
export function placedLine(ctx: CanvasRenderingContext2D, place: Place, text: string, alpha: number, t: number, at: number, v?: Verdict, ink: TextInk = PAPER_ON_INK, size = 44): void {
  if (alpha <= 0) return;
  const p = PLACES[place];
  const stampW = v ? 50 + v.length * 19 : 0;
  const max = p.max - stampW;
  drawText(ctx, text, { x: p.x, y: p.y, size, maxWidth: max, left: true }, 700, alpha, ink);
  if (!v) return;
  const w = textWidth(ctx, text, size, 700, max);
  stamp(ctx, v, p.x + w + 20 + stampW / 2, p.y + 2, t, at + 0.35, alpha);
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The top-right card slot (over the water, clear of you and of the prey). */
export const CARD: Box = { x: 1060, y: 104, w: 820, h: 236 };

/** A paper card sliding in from its nearer side; returns the slid box. */
export function card(ctx: CanvasRenderingContext2D, a: number, box: Box = CARD, fill = PAPER): Box {
  const slide = (1 - a) * (box.x + box.w / 2 < 960 ? -70 : 70);
  drawCard(ctx, box.x + slide, box.y, box.w, box.h, a * 0.95, fill);
  return { ...box, x: box.x + slide };
}

/** Ink text on a card, centred at x. */
export function ink(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, alpha: number, maxWidth: number, weight: 500 | 700 = 700, colour: TextInk = INK_ON_PAPER): void {
  drawText(ctx, text, { x, y, size, maxWidth }, weight, alpha, colour);
}

/** A map chip: a red pin and a place name on a dark pill. */
export function chip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, alpha: number, grey = false): void {
  if (alpha <= 0) return;
  const w = textWidth(ctx, text, 34, 700, 900) + 90;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(6,16,28,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y - 30, w, 60, 30);
  ctx.fill();
  ctx.fillStyle = grey ? '#8a8f96' : '#e0322b';
  ctx.beginPath();
  ctx.arc(x + 34, y - 6, 13, Math.PI, 0);
  ctx.lineTo(x + 34, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(x + 34, y - 6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawText(ctx, text, { x: x + 64, y, size: 34, maxWidth: 900, left: true }, 700, alpha, PAPER_ON_INK);
}

/** A red strike through a line `width` px wide centred on (x, y), drawn in over 0.25 s from `at`. */
export function strike(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, t: number, at: number, alpha: number): void {
  if (t < at || alpha <= 0) return;
  const w = width * ease((t - at) / 0.25);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = RED;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + 6);
  ctx.lineTo(x + w / 2, y - 6);
  ctx.stroke();
  ctx.restore();
}
