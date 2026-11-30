import { createRng } from '../src/sim/rng';
import { INK, PAPER, Pen } from '../src/art/pen';

/** Paper, engraved frame and labels for the specimens plate (dev only). */

export const SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif';

/** The paper: cream ground, fibres, foxing specks and a soft vignette. */
export function paper(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const rng = createRng(77);
  for (let i = 0; i < (w * h) / 900; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(120,96,60,0.06)' : 'rgba(255,255,250,0.18)';
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillRect(x, y, 1 + rng() * 2.5, 1);
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(150,110,60,${0.03 + rng() * 0.05})`;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, 1 + rng() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(120,90,50,0)');
  g.addColorStop(1, 'rgba(120,90,50,0.16)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  frame(new Pen(ctx, 5, 0.4), w, h);
  return canvas;
}

function frame(pen: Pen, w: number, h: number): void {
  const m = 26;
  const box = (d: number): { x: number; y: number }[] => [
    { x: m + d, y: m + d }, { x: w - m - d, y: m + d }, { x: w - m - d, y: h - m - d }, { x: m + d, y: h - m - d },
  ];
  pen.closed(box(0), 2.4, INK);
  pen.closed(box(7), 0.8, INK);
}

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, opts: { italic?: boolean; caps?: boolean; align?: CanvasTextAlign; alpha?: number } = {}): void {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.globalAlpha = opts.alpha ?? 0.9;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${opts.italic ? 'italic ' : ''}${size}px ${SERIF}`;
  if (opts.caps) ctx.letterSpacing = `${Math.round(size * 0.28)}px`;
  ctx.fillText(opts.caps ? s.toUpperCase() : s, x, y);
  ctx.restore();
}

/** A section heading between two fine rules. */
export function heading(ctx: CanvasRenderingContext2D, pen: Pen, s: string, cx: number, y: number, width: number): void {
  text(ctx, s, cx, y, 15, { caps: true });
  const half = width / 2;
  const gap = s.length * 7.5 + 30;
  pen.hair([{ x: cx - half, y: y - 5 }, { x: cx - gap, y: y - 5 }], 0.7, INK, 0.7);
  pen.hair([{ x: cx + gap, y: y - 5 }, { x: cx + half, y: y - 5 }], 0.7, INK, 0.7);
}
