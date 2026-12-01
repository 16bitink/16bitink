import { INK, type Pt } from '../../../src/art/pen';
import { dab, path, smoothLoop, softLine } from '../seal/art/paint';

/**
 * The herring gull's head (own units of ./gull.ts, facing +x): a flat crown
 * that slopes into the bill, a slight frown over a small pale yellow eye in
 * a thin orange-yellow ring with a catchlight, and a stout yellow bill with
 * a hooked tip, a clear gonys angle and the red spot on the lower mandible.
 * The bill is always shut: the meal's own bill never opens.
 */

/** Neck, nape, the flat crown, the forehead sloping into the bill; chin and throat back into the neck. */
export const HEAD = smoothLoop([
  { x: 22, y: -16 }, { x: 25.5, y: -22.5 }, { x: 31, y: -26.6 }, { x: 38, y: -27.6 }, { x: 43.5, y: -26.4 }, { x: 47.2, y: -23.6 }, { x: 48.6, y: -21.6 },
  { x: 48.4, y: -15.6 }, { x: 44, y: -13 }, { x: 37, y: -11.4 }, { x: 30, y: -9.6 }, { x: 24, y: -8.6 },
], 5);
/** The upper mandible: the culmen near straight, then down over the hook. */
const UPPER = smoothLoop([
  { x: 46.6, y: -22.6 }, { x: 53, y: -21.9 }, { x: 59, y: -21.2 }, { x: 63, y: -20.2 }, { x: 65.4, y: -18.5 }, { x: 66, y: -16.7 }, { x: 65.1, y: -15.9 },
  { x: 64.2, y: -16.7 }, { x: 60.5, y: -17.2 }, { x: 54, y: -17.5 }, { x: 47, y: -18 },
], 3);
/** The lower mandible: its underside dropping to the gonys angle (the red spot), then up to the tip. */
const LOWER = smoothLoop([
  { x: 47, y: -17.8 }, { x: 54, y: -17.3 }, { x: 60.5, y: -17 }, { x: 64.2, y: -16.4 }, { x: 63.6, y: -15.6 }, { x: 60.4, y: -14.3 },
  { x: 58.6, y: -14.2 }, { x: 53, y: -14.7 }, { x: 47.6, y: -15.3 },
], 3);
/** The shut line, gape to hook. */
const TOMIUM: readonly Pt[] = [{ x: 45.6, y: -18.3 }, { x: 50, y: -17.7 }, { x: 56, y: -17.4 }, { x: 61, y: -17.1 }, { x: 64.2, y: -16.6 }];
export const EYE: Pt = { x: 41.2, y: -22.4 };

function ink(ctx: CanvasRenderingContext2D, w: number, alpha: number): void {
  ctx.strokeStyle = INK;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function strokeLine(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
}

/** The small pale eye: orange-yellow orbital ring, straw iris, small pupil, catchlight; a flat lid gives the frown (lifted when alarmed). */
function paintEye(ctx: CanvasRenderingContext2D, alarm: number, px: number): void {
  const { x, y } = EYE;
  const r = 1.45 + 0.3 * alarm;
  const ring = r + 0.55;
  ctx.save();
  ctx.fillStyle = '#e9a03a';
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(x - 0.2, y - 0.2, 0.1, x, y, r);
  iris.addColorStop(0, '#fbf4cf');
  iris.addColorStop(0.65, '#efe29c');
  iris.addColorStop(1, '#b59c55');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a0b0d';
  ctx.beginPath();
  ctx.arc(x + 0.1, y, r * (0.4 - 0.08 * alarm), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.36, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // The lid: white feathering over the top of the ring, sloping down towards the bill (the frown).
  const back = y - ring * (0.5 + 0.55 * alarm);
  const front = y - ring * (0.12 + 0.75 * alarm);
  ctx.beginPath();
  ctx.arc(x, y, ring + 0.05, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f1f4f7';
  path(ctx, [{ x: x - ring - 1, y: back }, { x: x + ring + 1, y: front }, { x: x + ring + 1, y: y - ring - 1 }, { x: x - ring - 1, y: y - ring - 1 }]);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ink(ctx, px * 0.9, 0.75);
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, Math.PI * 2);
  ctx.stroke();
  ink(ctx, px * 1.1, 0.8);
  strokeLine(ctx, [{ x: x - ring - 0.3, y: back }, { x: x + ring + 0.4, y: front }]);
  ctx.restore();
}

function paintBill(ctx: CanvasRenderingContext2D, px: number): void {
  const lower = ctx.createLinearGradient(0, -17.5, 0, -14);
  lower.addColorStop(0, '#f3cf45');
  lower.addColorStop(1, '#c9921c');
  const upper = ctx.createLinearGradient(0, -22.6, 0, -16.5);
  upper.addColorStop(0, '#f9dd5c');
  upper.addColorStop(0.55, '#efc22e');
  upper.addColorStop(1, '#d59d1c');
  for (const [shape, fill] of [[LOWER, lower], [UPPER, upper]] as const) {
    ctx.save();
    ctx.fillStyle = fill;
    path(ctx, shape);
    ctx.fill();
    ctx.clip();
    if (shape === LOWER) {
      // The red gonys spot.
      dab(ctx, 59.6, -15.3, 1.9, '206,44,34', 1);
      dab(ctx, 59.8, -15.4, 1.1, '226,62,44', 0.9);
    } else {
      softLine(ctx, [{ x: 49, y: -21.4 }, { x: 57, y: -20.8 }, { x: 62.5, y: -19.6 }], 1.3, '#fff3bf', 0.75, 3);
      dab(ctx, 65, -17.2, 1.6, '200,128,40', 0.5);
      dab(ctx, 48.5, -19.6, 2.4, '170,120,30', 0.35);
    }
    ctx.restore();
    ctx.save();
    ink(ctx, px * 1.15, 0.82);
    path(ctx, shape);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ink(ctx, px * 1.2, 0.9);
  strokeLine(ctx, TOMIUM);
  // The nostril: a thin slit along the upper mandible.
  ink(ctx, px * 0.9, 0.55);
  strokeLine(ctx, [{ x: 51.6, y: -19.9 }, { x: 54.6, y: -19.7 }]);
  ctx.restore();
}

/** The head and bill, on top of the body's neck. */
export function paintHead(ctx: CanvasRenderingContext2D, alarm: number, px: number): void {
  const g = ctx.createLinearGradient(36, -28, 38, -9);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#f6f8fa');
  g.addColorStop(1, '#e2e8ed');
  ctx.save();
  ctx.fillStyle = g;
  path(ctx, HEAD);
  ctx.fill();
  ctx.clip();
  // Light from above; the cheek and throat turn away into cool shadow.
  dab(ctx, 36, -25, 7, '255,255,255', 0.9);
  dab(ctx, 38, -13, 6, '138,156,178', 0.26);
  dab(ctx, 45, -14, 4, '150,166,186', 0.3);
  // The brow ridge over the eye, a shade of grey: the gull's frown.
  softLine(ctx, [{ x: EYE.x - 3.2, y: EYE.y - 3.1 }, { x: EYE.x + 3.6, y: EYE.y - 1.9 }], 1.8, '#8d9bab', 0.38 * (1 - 0.6 * alarm), 4);
  // Fine feathering on the nape and cheek, in thin ink.
  ink(ctx, px * 0.6, 0.06);
  for (let i = 1; i < 4; i++) strokeLine(ctx, [{ x: 26 + i * 2.6, y: -21 + i * 1.6 }, { x: 28 + i * 2.6, y: -17.5 + i * 1.2 }, { x: 28.6 + i * 2.4, y: -13.5 + i * 0.6 }]);
  ctx.restore();
  // Ink on the crown, forehead and chin; the nape and throat run on into the neck unbroken.
  ctx.save();
  ink(ctx, px * 1.5, 0.8);
  strokeLine(ctx, HEAD.slice(5, 32));
  ink(ctx, px * 1.3, 0.7);
  strokeLine(ctx, HEAD.slice(35, 46));
  ctx.restore();
  paintBill(ctx, px);
  paintEye(ctx, alarm, px);
}
