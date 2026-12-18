import { INK, makeCanvas, Pen, type Pt } from './pen';
import { ART_RES } from './propArt';

/** In-game size of a sinking chili pepper; the texture is CHILI_SIZE * ART_RES square. */
export const CHILI_SIZE = 56;
export const CHILI_KEY = 'chili';

const RED = '#c43a2b';
const RED_DARK = '#8f2419';
const GREEN = '#4f8a3a';

/** A hot chili pepper in the pen style: a curved red body, a green cap and stalk, a glint of light. */
export function drawChili(ctx: CanvasRenderingContext2D, seed: number): void {
  const S = ART_RES;
  const pen = new Pen(ctx, seed, 0.45);
  const P = (x: number, y: number): Pt => ({ x: (CHILI_SIZE / 2 + x) * S, y: (CHILI_SIZE / 2 + y) * S });
  // The body: a curved cone, broad at the shoulder, tapering to a point at the lower left.
  const spine = (t: number): Pt => {
    const u = 1 - t;
    return { x: u * u * 7 + 2 * u * t * 12 + t * t * -15, y: u * u * -9 + 2 * u * t * 11 + t * t * 21 };
  };
  const steps = 14;
  const edge = (side: 1 | -1): Pt[] => Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const a = spine(Math.max(0, t - 0.02));
    const b = spine(Math.min(1, t + 0.02));
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const half = 9.5 * Math.pow(1 - t, 0.75) * (t < 0.12 ? 0.85 + t * 1.2 : 1);
    const c = spine(t);
    return P(c.x + (-(b.y - a.y) / len) * half * side, c.y + ((b.x - a.x) / len) * half * side);
  });
  const outline = [...edge(1), ...edge(-1).reverse()];
  pen.fill(outline, RED, 0.95);
  pen.hatch(outline, 2.6 * S, 0.9, 0.5 * S, { color: RED_DARK, alpha: 0.5 });
  pen.closed(outline, 1.4 * S, INK);
  // The cap and stalk, sat on the shoulder.
  const top = spine(0);
  const cap = [P(top.x - 8, top.y + 1), P(top.x - 5, top.y - 4), P(top.x + 5, top.y - 4), P(top.x + 8, top.y + 1), P(top.x, top.y + 3)];
  pen.fill(cap, GREEN, 0.95);
  pen.closed(cap, 1.1 * S, INK);
  pen.stroke([P(top.x, top.y - 4), P(top.x - 1, top.y - 10), P(top.x + 4, top.y - 14), P(top.x + 8, top.y - 14)], 1.6 * S, INK);
  // A glint on the shoulder.
  pen.hair([P(13, 0), P(13, 5), P(10, 10)], 0.9 * S, '#fff6e0', 0.9);
}

/** Draws the pepper once into a texture of its own the scene can use as `CHILI_KEY`. */
export function ensureChiliTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(CHILI_KEY)) return;
  const { canvas, ctx } = makeCanvas(CHILI_SIZE * ART_RES, CHILI_SIZE * ART_RES);
  drawChili(ctx, 17);
  scene.textures.addCanvas(CHILI_KEY, canvas);
}
