import { baked } from '../canvasCache';
import { SHINE } from '../palette';
import { ellipse, INK, makeCanvas, Pen } from '../pen';

/**
 * Chapter 5 (The Old Lake) things drawn with the Pen: the Volvox's daughter
 * colonies (small green balls of cells seen through the mother's wall) and
 * the soft ring halo that marks a sister of your colony.
 */
export const DAUGHTER = { px: 96, r: 40, frames: 3 } as const;
export const HALO = { px: 128 } as const;

export const daughterKey = (f: number): string => `ch5-daughter-${f % DAUGHTER.frames}`;
export const HALO_KEY = 'ch5-halo';

const GREEN = { wash: '#8fbf5a', deep: '#3f6b25', cell: '#cfe6a0' };

/** A daughter colony: a green ball dotted with its own cells, a darker heart. */
export function daughterCanvas(f: number): HTMLCanvasElement {
  return baked(daughterKey(f), DAUGHTER.px, DAUGHTER.px, (ctx) => {
    const c = DAUGHTER.px / 2;
    const R = DAUGHTER.r;
    const pen = new Pen(ctx, 9800 + f * 977, 0.7);
    const ball = ellipse(c, c, R, R * 0.96, 26);
    pen.fill(ball, GREEN.wash, 0.95);
    pen.stipple(ball, 160, (x, y) => Math.max(0.05, ((x - c) + (y - c)) / (R * 2) + 0.35), 0.8, GREEN.deep);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + f * 0.2;
      pen.dot(c + Math.cos(a) * R * 0.72, c + Math.sin(a) * R * 0.7, 3.2, GREEN.cell, 0.95);
    }
    pen.dot(c + 3, c + 4, R * 0.3, GREEN.deep, 0.35);
    pen.dot(c - R * 0.35, c - R * 0.4, 3.5, SHINE, 0.9);
    pen.closed(ball, 2.4, INK);
  });
}

/** A soft cream ring (bright at the cell's skin, fading out): the sister's halo. */
export function haloCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(HALO.px, HALO.px);
  const h = HALO.px / 2;
  const g = ctx.createRadialGradient(h, h, h * 0.6, h, h, h);
  g.addColorStop(0, 'rgba(255, 246, 214, 0)');
  g.addColorStop(0.12, 'rgba(255, 244, 205, 0.95)');
  g.addColorStop(0.4, 'rgba(255, 232, 170, 0.45)');
  g.addColorStop(1, 'rgba(255, 232, 170, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, HALO.px, HALO.px);
  return canvas;
}

export function ch5Bakes(): readonly (readonly [string, () => HTMLCanvasElement])[] {
  return [
    ...Array.from({ length: DAUGHTER.frames }, (_, f) => [daughterKey(f), () => daughterCanvas(f)] as const),
    [HALO_KEY, haloCanvas],
  ];
}
