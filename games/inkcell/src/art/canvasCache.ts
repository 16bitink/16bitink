import { makeCanvas } from './pen';

/**
 * Every drawing is baked once into a canvas and kept by key, so the Phaser
 * textures, the editor thumbnails and the specimens plate share one bake.
 */
const cache = new Map<string, HTMLCanvasElement>();

export function baked(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  draw(ctx);
  cache.set(key, canvas);
  return canvas;
}

/** Number of baked drawings (for the dev pages). */
export const bakedCount = (): number => cache.size;
