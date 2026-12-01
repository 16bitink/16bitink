import { createRng } from '../../../src/logic/rng';
import { makeCanvas } from '../../../src/art/pen';
import { VIDEO } from '../short';
import { BASE_ZOOM, C0, camAt } from './camera';
import { DRIFT } from './path';

/**
 * The rainforest far behind the branch: dark and plain, so the snake and
 * the tokay read. Out-of-focus trunks, soft clumps of leaves, a shaft of
 * light and a few bokeh specks, on a strip that repeats sideways. It slides
 * by slower than the branch (it's far off), exactly one strip a loop, and
 * doesn't grow with the snake.
 */
const PAR = 0.32;
/** The strip's width: what it slides by in one loop. */
export const STRIP_W = Math.abs(PAR * BASE_ZOOM * DRIFT.x);
const STRIP_H = VIDEO.height + 240;

function soft(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number): void {
  for (const dx of [-STRIP_W, 0, STRIP_W]) {
    ctx.save();
    ctx.translate(x + dx, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(0.6, `rgba(${rgb},${alpha * 0.6})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
}

function paintStrip(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(Math.ceil(STRIP_W) + 2, STRIP_H);
  const rng = createRng(4411);
  const g = ctx.createLinearGradient(0, 0, 0, STRIP_H);
  g.addColorStop(0, '#0c1713');
  g.addColorStop(0.35, '#15261d');
  g.addColorStop(0.6, '#132219');
  g.addColorStop(1, '#070d0a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, STRIP_H);
  // Far trunks: tall soft bands.
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.3 + rng() * 0.4) * (STRIP_W / 3);
    for (let y = -100; y < STRIP_H + 100; y += 60) soft(ctx, x + Math.sin(y * 0.003 + i) * 12, y, 70 + rng() * 30, 90, '30,44,34', 0.35);
  }
  // Leaf clumps, dark green, here and there lit.
  for (let i = 0; i < 26; i++) {
    const lit = rng() < 0.3;
    soft(ctx, rng() * STRIP_W, rng() * STRIP_H, 90 + rng() * 140, 60 + rng() * 80, lit ? '54,84,44' : '26,48,32', lit ? 0.4 : 0.5);
  }
  // Bokeh specks of sky through the canopy.
  for (let i = 0; i < 9; i++) soft(ctx, rng() * STRIP_W, 80 + rng() * 700, 14 + rng() * 20, 14 + rng() * 20, '150,180,110', 0.12 + rng() * 0.1);
  return canvas;
}

export interface Backdrop {
  readonly strip: HTMLCanvasElement;
}

export const bakeBackdrop = (): Backdrop => ({ strip: paintStrip() });

/** How far the strip has slid at t, screen px: one strip a loop sideways, back where it was up and down. */
export function backdropShift(t: number): { readonly x: number; readonly y: number } {
  const c = camAt(t);
  const f = (c.x - C0.x) / DRIFT.x;
  return { x: -PAR * BASE_ZOOM * (c.x - C0.x), y: -PAR * BASE_ZOOM * (c.y - C0.y - DRIFT.y * f) };
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, b: Backdrop, t: number): void {
  const s = backdropShift(t);
  const x0 = ((s.x % STRIP_W) + STRIP_W) % STRIP_W - STRIP_W;
  // Each strip is drawn at its canvas's own (whole-pixel) width, a hair past STRIP_W, so neighbours overlap with no seam.
  for (let x = x0; x < VIDEO.width + 40; x += STRIP_W) ctx.drawImage(b.strip, x, -120 + s.y);
}
