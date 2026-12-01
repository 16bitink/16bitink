import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine } from '../../pelican/art/ink';
import { dab, path, smoothLoop } from '../../seal/art/paint';

/**
 * The gag's code-drawn props: the drinks' colours (for the drops flung off the
 * rims), loose drops, and a serving tray. The arms and glasses themselves are
 * painted cut-outs (paintedArms.ts).
 */

export interface Glass {
  /** The drink: its colour and its pale top (the painted glasses' drinks, for the drops). */
  readonly drink: string;
  readonly foam: string;
}

export const ORANGE: Glass = { drink: '#f29a28', foam: '#ffd27a' };
export const COLA: Glass = { drink: '#5a2c1a', foam: '#d8b48c' };
export const LEMON: Glass = { drink: '#f1d74a', foam: '#fff3b0' };
export const BERRY: Glass = { drink: '#c2344a', foam: '#f6a6b0' };

/** A drop of drink flying off. */
export function drawDrop(ctx: CanvasRenderingContext2D, p: Pt, r: number, colour: string, boil: number): void {
  const drop = smoothLoop([{ x: p.x, y: p.y - r * 1.6 }, { x: p.x + r, y: p.y }, { x: p.x, y: p.y + r }, { x: p.x - r, y: p.y }], 4);
  fillShape(ctx, drop, colour);
  dab(ctx, p.x - r * 0.3, p.y - r * 0.2, r * 0.5, '255,255,255', 0.8);
  inkLine(ctx, drop, 1, 0.6, boil, true);
}

/** A round silver serving tray, seen from a little above (centre at `at`, `r` across), struck through in red by `strike` (0..1). */
export function drawTray(ctx: CanvasRenderingContext2D, at: Pt, r: number, strike: number, boil: number): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  const rim = Array.from({ length: 33 }, (_, i) => ({ x: Math.cos((i / 32) * Math.PI * 2) * r, y: Math.sin((i / 32) * Math.PI * 2) * r * 0.42 }));
  const inner = rim.map((p) => ({ x: p.x * 0.86, y: p.y * 0.84 }));
  const g = ctx.createLinearGradient(0, -r * 0.42, 0, r * 0.42);
  g.addColorStop(0, '#f2f4f6');
  g.addColorStop(1, '#9aa4ae');
  fillShape(ctx, [...rim.map((p) => ({ x: p.x, y: p.y + 10 }))], '#6f7883');
  fillShape(ctx, rim, g);
  const h = ctx.createLinearGradient(-r, 0, r, 0);
  h.addColorStop(0, '#c9d0d6');
  h.addColorStop(0.4, '#ffffff');
  h.addColorStop(1, '#aab3bc');
  fillShape(ctx, inner, h);
  inkLine(ctx, rim, 1.6, 0.85, boil, true);
  inkLine(ctx, inner, 1, 0.5, boil, true);
  if (strike > 0) {
    const a = { x: -r * 1.1, y: -r * 0.7 };
    const b = { x: r * 1.1, y: r * 0.7 };
    const e = { x: a.x + (b.x - a.x) * strike, y: a.y + (b.y - a.y) * strike };
    ctx.save();
    ctx.strokeStyle = '#1a1410';
    ctx.lineCap = 'round';
    ctx.lineWidth = 26;
    ctx.globalAlpha = 0.8;
    path(ctx, [a, e]);
    ctx.stroke();
    ctx.strokeStyle = '#ff4a36';
    ctx.lineWidth = 16;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
