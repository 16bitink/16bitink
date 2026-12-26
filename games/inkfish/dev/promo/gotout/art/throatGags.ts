import type { Pt } from '../../../../src/art/pen';
import { inkLine, within } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { H, W } from '../contract';
import { hatch, oval, washed } from './wash';

/** More ways to see how small 15 inches is: a wooden ruler across the ring, a beach ball stuck in it, and the way down from the side. */

const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];

/** A ruler from 0 to 15 inches: `x0` to `x1` are those marks, `lit` 0 .. 15 how far it has been read. */
export function drawRuler(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, lit: number, boil: number): void {
  const inch = (x1 - x0) / 15;
  const body = box(x0 - 46, y, x1 + 46, y + 130);
  washed(ctx, body, [[0, '#ffe49a'], [0.5, '#eebf5c'], [1, '#b27c2c']], 6, boil, () => {
    for (let i = 0; i < 6; i++) softLine(ctx, [{ x: x0 - 40, y: y + 18 + i * 21 }, { x: (x0 + x1) / 2, y: y + 14 + i * 22 }, { x: x1 + 40, y: y + 20 + i * 21 }], 3, '#8a5a1c', 0.3, 1);
    ctx.fillStyle = 'rgba(255,91,77,0.45)';
    ctx.fillRect(x0, y, inch * lit, 130);
  });
  ctx.font = '400 40px "Luckiest Guy"';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2a1708';
  for (let i = 0; i <= 30; i++) {
    const x = x0 + (i * inch) / 2;
    inkLine(ctx, [{ x, y: y + 3 }, { x, y: y + (i % 2 ? 24 : 44) }], i % 2 ? 3 : 5, 0.9, 0);
    if (i % 2 === 0 && (i / 2) % 5 === 0) ctx.fillText(String(i / 2), x, y + 98);
  }
}

export function drawBeachBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number, boil: number): void {
  const ball = oval(x, y, r, r, 0, 44);
  washed(ctx, ball, [[0, '#ffffff'], [1, '#dfe8e6']], 6, boil, () => {
    ['#f04e3e', '#fff6e0', '#2f9fd8', '#ffd23a', '#fff6e0', '#3cb56a'].forEach((c, i) => {
      const a = turn + (i * Math.PI) / 3;
      const hub = { x: x + r * 0.2, y: y - r * 0.25 };
      const rim = Array.from({ length: 9 }, (_, j) => ({ x: x + Math.cos(a + (j / 8) * (Math.PI / 3)) * r * 1.05, y: y + Math.sin(a + (j / 8) * (Math.PI / 3)) * r * 1.05 }));
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      rim.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.fill();
      inkLine(ctx, [hub, rim[0]!], 4, 0.85, boil);
    });
    dab(ctx, x + r * 0.45, y + r * 0.55, r * 0.9, '30,20,40', 0.5);
    dab(ctx, x - r * 0.4, y - r * 0.45, r * 0.42, '255,255,255', 0.95);
    hatch(ctx, oval(x + r * 0.5, y + r * 0.5, r * 0.6, r * 0.6), 0.8, 13, 0.4, 4);
  });
  washed(ctx, oval(x + r * 0.2, y - r * 0.25, r * 0.13, r * 0.13, 0, 18), [[0, '#ffffff'], [1, '#c8d4d2']], 4, boil);
}

const NECK = { x0: 1150, x1: 1920 } as const;
const wallAt = (x: number, side: -1 | 1): number => {
  const u = Math.max(0, Math.min(1, (x - 560) / (NECK.x0 - 560)));
  const s = u * u * (3 - 2 * u);
  return 545 + side * (470 * (1 - s) + 150 * s) + 9 * Math.sin(x / 60 + side);
};

/** From the side: the big cave of the mouth on the left, narrowing to the throat on the right. */
export function drawFunnel(ctx: CanvasRenderingContext2D, boil: number): void {
  const g = ctx.createLinearGradient(300, 0, W, 0);
  for (const [at, c] of [[0, '#ffc49a'], [0.4, '#e98b74'], [0.62, '#a5444c'], [1, '#3a101c']] as const) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  dab(ctx, 420, 520, 620, '255,240,196', 0.75);
  for (const side of [-1, 1] as const) {
    const edge = Array.from({ length: 70 }, (_, i) => ({ x: -20 + i * 29, y: wallAt(-20 + i * 29, side) }));
    const off = side < 0 ? -40 : H + 40;
    const flesh = [...edge, { x: W + 60, y: off }, { x: -20, y: off }];
    washed(ctx, flesh, side < 0 ? [[0, '#7c2c3a'], [1, '#e8788c']] : [[0, '#f0929a'], [1, '#7c2c3a']], 8, boil, () => {
      hatch(ctx, flesh, 0.7 * side, 17, 0.35, 5, '#5d1a2a');
      for (let k = 1; k < 6; k++) softLine(ctx, edge.map((p) => ({ x: p.x, y: p.y + side * k * 44 })), 5, '#ffd0c0', 0.4, 1);
    });
    within(ctx, flesh, () => softLine(ctx, edge.map((p) => ({ x: p.x, y: p.y + side * 14 })), 16, '#ffe0cc', 0.7, 2));
  }
}
export const THROAT_MOUTH: Pt = { x: NECK.x0, y: 545 };
