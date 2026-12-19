import { INK, Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { VIDEO } from '../short';

/** Stage curtains: two red velvet drapes that part to the sides, a valance with gold bulbs above. */

const RED = '#a22636';
const RED_DARK = '#4e0b18';
const GOLD = '#e8b84a';

/** One drape from the screen's edge to `edge` (x), folds running down. `side` -1 the left drape, 1 the right. */
function drape(ctx: CanvasRenderingContext2D, pen: Pen, side: -1 | 1, edge: number, gather: number): void {
  const h = VIDEO.height;
  const far = side < 0 ? -80 : VIDEO.width + 80;
  const inner = (y: number): number => edge + side * 0 - side * 38 * Math.sin((y / h) * Math.PI) ** 2 + side * 30 * (y / h) ** 2;
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) pts.push({ x: inner((i / 24) * h), y: (i / 24) * h });
  pts.push({ x: far, y: h }, { x: far, y: 0 });
  pen.fill(pts, '#fffaf0', 1);
  pen.fill(pts, RED, 0.96);
  const folds = 9;
  pen.clipped(pts, () => {
    for (let i = 0; i < folds; i++) {
      const u = (i + 0.5) / folds;
      const x0 = side < 0 ? lerpX(far, edge - 20, u) : lerpX(far, edge + 20, u);
      const w = 28 + 22 * (1 - gather);
      ctx.fillStyle = RED_DARK;
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.moveTo(x0 - w, 0);
      ctx.bezierCurveTo(x0 - w + 12, h * 0.35, x0 - w - 10, h * 0.7, x0 - w + 4, h);
      ctx.lineTo(x0 + w, h);
      ctx.bezierCurveTo(x0 + w + 10, h * 0.7, x0 + w - 12, h * 0.35, x0 + w, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      pen.stroke([{ x: x0, y: 0 }, { x: x0 + 6, y: h * 0.35 }, { x: x0 - 4, y: h * 0.7 }, { x: x0 + 2, y: h }], 3.4, INK, 0.75, false);
    }
    pen.hatch(pts, 9, Math.PI / 2 + 0.05, 1.2, { color: RED_DARK, alpha: 0.28 });
  });
  pen.stroke(pts.slice(0, 25), 5, INK);
  // A gold tie-back tassel.
  const ty = 1180;
  const tx = inner(ty) - side * 4;
  pen.stroke([{ x: tx - side * 90, y: ty }, { x: tx, y: ty + 6 }], 12, GOLD, 1, false);
  pen.stroke([{ x: tx - side * 90, y: ty }, { x: tx, y: ty + 6 }], 3, INK, 0.9, false);
}

const lerpX = (a: number, b: number, u: number): number => a + (b - a) * u;

/** Draws both drapes, `open` 0 shut .. 1 parted out of sight. */
export function drawCurtains(ctx: CanvasRenderingContext2D, open: number, boil: number): void {
  if (open >= 0.999) return;
  const pen = new Pen(ctx, 7700 + (boil % BOIL_FRAMES) * 977, 1.1);
  const half = VIDEO.width / 2;
  const slide = open * (half + 100);
  drape(ctx, pen, -1, half + 8 - slide, open);
  drape(ctx, pen, 1, half - 8 + slide, open);
  // The valance and its bulbs, over the top; it lifts out of the frame as the drapes part.
  ctx.save();
  ctx.translate(0, -open * 340);
  const top: Pt[] = [{ x: 0, y: 0 }, { x: VIDEO.width, y: 0 }];
  for (let i = 12; i >= 0; i--) top.push({ x: (i / 12) * VIDEO.width, y: 250 + 38 * Math.sin(i * Math.PI) ** 2 + 0 * i });
  pen.fill(top, '#fffaf0', 1);
  pen.fill(top, RED_DARK, 0.97);
  pen.hatch(top, 12, Math.PI / 2, 1.2, { color: '#14040a', alpha: 0.4 });
  pen.stroke(top.slice(2), 5, INK);
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 117.5;
    const g = ctx.createRadialGradient(x, 210, 4, x, 210, 46);
    g.addColorStop(0, 'rgba(255,240,170,1)');
    g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 50, 160, 100, 100);
    pen.dot(x, 210, 12, '#fff3b0', 1);
    pen.circle(x, 210, 12, 2.4, INK);
  }
  ctx.restore();
  ctx.restore();
}
