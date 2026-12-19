import { INK, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { BOIL_FRAMES } from '../../../src/art/textures';

/** The den: a rock overhang and the rock the octopus sleeps on, in pen, hatching and stipple. */

const ROCK = '#8a8077';
const ROCK_DARK = '#4e463f';
const ROCK_LIGHT = '#bdb2a3';

/** A lumpy closed blob around (cx, cy), radii rx and ry, bumps from `seed`. */
export function lump(cx: number, cy: number, rx: number, ry: number, seed: number, bump = 0.12, steps = 40): Pt[] {
  const rng = createRng(seed);
  const ph = [rng() * 6, rng() * 6, rng() * 6];
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const k = 1 + bump * (Math.sin(3 * a + ph[0]!) * 0.5 + Math.sin(5 * a + ph[1]!) * 0.3 + Math.sin(9 * a + ph[2]!) * 0.2);
    return { x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k };
  });
}

function rock(ctx: CanvasRenderingContext2D, shape: readonly Pt[], pen: Pen, dim: number, lightFrom: Pt): void {
  pen.fill(shape, '#fffaf0', 1);
  pen.fill(shape, ROCK, 0.92 * dim + 0.05);
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const rx = (Math.max(...xs) - Math.min(...xs)) / 2;
  const ry = (Math.max(...ys) - Math.min(...ys)) / 2;
  pen.clipped(shape, () => {
    const g = ctx.createRadialGradient(lightFrom.x, lightFrom.y, 10, cx, cy, Math.max(rx, ry) * 1.25);
    g.addColorStop(0, ROCK_LIGHT);
    g.addColorStop(1, ROCK_DARK);
    ctx.globalAlpha = 0.5 * dim;
    ctx.fillStyle = g;
    ctx.fillRect(cx - rx - 20, cy - ry - 20, rx * 2 + 40, ry * 2 + 40);
    ctx.globalAlpha = 1;
    pen.hatch(shape, 11, 0.9, 1.3, { color: ROCK_DARK, alpha: 0.35 * dim, onlyBelow: cy });
    pen.hatch(shape, 15, -0.7, 1.1, { color: ROCK_DARK, alpha: 0.3 * dim, onlyBelow: cy + ry * 0.25 });
  });
  pen.stipple(shape, 340, (_x, y) => 0.2 + 0.7 * Math.min(1, Math.max(0, (y - cy) / ry + 0.5)), 1.4, ROCK_DARK);
  pen.closed(shape, 3.4, INK);
}

/** Draws the den behind the octopus. `dim` 1 normal, lower in the dark. */
export function drawDen(ctx: CanvasRenderingContext2D, boil: number, dim = 1): void {
  const b3 = boil % BOIL_FRAMES;
  const pen = new Pen(ctx, 9100 + b3 * 977, 1.1);
  // The overhang over the top and the walls at both sides, the cave mouth between.
  rock(ctx, lump(120, 120, 330, 330, 11, 0.1), pen, dim, { x: 100, y: 40 });
  rock(ctx, lump(980, 60, 360, 300, 12, 0.1), pen, dim, { x: 900, y: 0 });
  rock(ctx, lump(540, -40, 560, 230, 13, 0.08), pen, dim, { x: 540, y: -100 });
  rock(ctx, lump(-60, 980, 230, 520, 14, 0.1), pen, dim, { x: -20, y: 760 });
  rock(ctx, lump(1150, 940, 260, 560, 15, 0.1), pen, dim, { x: 1100, y: 700 });
  // The rock it sleeps on.
  rock(ctx, lump(540, 1620, 640, 330, 16, 0.07, 56), pen, dim, { x: 420, y: 1380 });
  rock(ctx, lump(150, 1700, 240, 170, 17, 0.14), pen, dim, { x: 100, y: 1600 });
  rock(ctx, lump(960, 1730, 250, 190, 18, 0.14), pen, dim, { x: 900, y: 1620 });
}
