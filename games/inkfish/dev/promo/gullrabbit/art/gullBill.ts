import { fillShape, inkLine, unitPx, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { CORNER, type GullHead, jawToHead } from './gullRig';

/**
 * The great black-backed gull's bill: heavy and deep at the base, tapering a
 * little to a strong hooked tip, the lower mandible with a sharp gonys angle
 * and the red spot on it. Bright yellow with a paler horn tip, lit along the
 * culmen, shaded along the cutting edges, with the slit of the nostril.
 * Both mandibles open from one fleshy corner (the gape) back in the face.
 */

/** The upper mandible (head frame): feathered base at x 29, the hook's point at about 94, 16. */
const UPPER = smoothLoop([
  { x: 29, y: -9.5 }, { x: 44, y: -7.8 }, { x: 60, y: -5.8 }, { x: 74, y: -3.9 }, { x: 84, y: -2 }, { x: 91, y: 1.6 }, { x: 95.6, y: 6.4 },
  { x: 97.2, y: 11.6 }, { x: 96.4, y: 15.4 }, { x: 94.2, y: 17.6 }, { x: 92.2, y: 15.6 }, { x: 90.4, y: 13.2 }, { x: 84, y: 11.9 }, { x: 66, y: 11.6 },
  { x: 48, y: 11.9 }, { x: 34, y: 12.1 }, { x: 25.5, y: 12 }, { x: 23.4, y: 10.2 }, { x: 24.6, y: 3 }, { x: 27, y: -4.5 },
], 3);

/** The lower mandible (hinge frame, x along the jaw): deep at its feathered base, slimmer, then the gonys angle at about 54, 15. */
const LOWER = smoothLoop([
  { x: -3, y: -0.6 }, { x: 20, y: -0.6 }, { x: 42, y: -0.4 }, { x: 58, y: 0.2 }, { x: 62.4, y: 1 }, { x: 66.4, y: 2.6 },
  { x: 65.6, y: 5.6 }, { x: 61, y: 9.6 }, { x: 55.4, y: 14.6 }, { x: 53.4, y: 15.2 }, { x: 46, y: 12 }, { x: 36, y: 9.6 }, { x: 20, y: 10.8 },
  { x: 6, y: 12.6 }, { x: -4, y: 7 },
], 3);
/** The smoothed index of the lower mandible's tip: before it, its top (cutting) edge. */
const LOWER_TIP = 15;

export function paintUpperBill(ctx: CanvasRenderingContext2D, boil: number): void {
  const px = unitPx(ctx);
  const g = ctx.createLinearGradient(0, -9, 0, 13);
  g.addColorStop(0, '#fdeb98');
  g.addColorStop(0.28, '#f6d444');
  g.addColorStop(0.7, '#e7b628');
  g.addColorStop(1, '#bd881b');
  fillShape(ctx, UPPER, g);
  within(ctx, UPPER, () => {
    // A cooler, greener base, the side rounding into shade below, a paler horn-coloured hook.
    dab(ctx, 30, 2, 13, '196,184,70', 0.35);
    softLine(ctx, [{ x: 34, y: 6 }, { x: 60, y: 5.5 }, { x: 84, y: 6.5 }], 6, '#c8901e', 0.25, 4);
    dab(ctx, 92, 5, 11, '252,244,200', 0.55);
    dab(ctx, 95, 13, 5, '176,112,36', 0.4);
    softLine(ctx, [{ x: 33, y: -6.8 }, { x: 58, y: -5.6 }, { x: 78, y: -3 }, { x: 89, y: 0.6 }], 3.4, '#fffbe4', 0.85, 3);
    softLine(ctx, [{ x: 36, y: 10.9 }, { x: 66, y: 10.7 }, { x: 87, y: 11 }], 1.8, '#9c6416', 0.3, 2);
    // The nostril: a narrow slit with a lit lip above it.
    taper(ctx, [{ x: 46, y: 2 }, { x: 51, y: 1.3 }, { x: 56, y: 1 }], 1.3, 0.4, '#5b3a10', 0.8);
    softLine(ctx, [{ x: 45, y: 0.4 }, { x: 57, y: -0.6 }], 1 * px, '#fff6c8', 0.7, 1);
  });
  inkLine(ctx, UPPER, 1.15, 0.82, boil, true);
  inkLine(ctx, [{ x: 84, y: 11.8 }, { x: 90, y: 12.6 }, { x: 93.5, y: 15.5 }], 0.8, 0.5, boil);
}

export function paintLowerBill(ctx: CanvasRenderingContext2D, gape: number, boil: number): void {
  const px = unitPx(ctx);
  // In the upper mandible's shadow along its top edge, lit on its side, warm under the gonys.
  const g = ctx.createLinearGradient(0, 0, 0, 15);
  g.addColorStop(0, '#c99a22');
  g.addColorStop(0.22, '#ecc63c');
  g.addColorStop(0.55, '#f3d04a');
  g.addColorStop(1, '#c48a1c');
  fillShape(ctx, LOWER, g);
  within(ctx, LOWER, () => {
    dab(ctx, 60, 4, 8, '252,242,196', 0.45);
    softLine(ctx, [{ x: 2, y: 1.2 }, { x: 40, y: 1.5 }, { x: 62, y: 2.2 }], 1.6, '#9a6616', 0.26, 2);
    softLine(ctx, [{ x: 12, y: 9.6 }, { x: 34, y: 9.4 }, { x: 50, y: 13.2 }], 1.6 * px, '#fff0b4', 0.4, 1);
    // The red spot at the gonys angle.
    ctx.save();
    ctx.translate(53.6, 12.4);
    ctx.scale(1.45, 1);
    const r = ctx.createRadialGradient(0, 0, 0.4, 0, 0, 4.6);
    r.addColorStop(0, 'rgba(214,40,30,1)');
    r.addColorStop(0.55, 'rgba(210,44,32,0.92)');
    r.addColorStop(1, 'rgba(210,44,32,0)');
    ctx.fillStyle = r;
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    softLine(ctx, [{ x: 48, y: 10.6 }, { x: 54, y: 9.8 }, { x: 59, y: 9.2 }], 1.2, '#ffb59a', 0.35, 1);
  });
  // Shut, the upper mandible's edge is the one gape line; open, the lower's own top edge shows.
  if (gape > 0.05) inkLine(ctx, LOWER, 1.1, 0.8, boil, true);
  else inkLine(ctx, [...LOWER.slice(LOWER_TIP - 1), LOWER[0]!], 1.1, 0.8, boil);
}

/** The mouth's lining between the jaws (head frame). */
export function paintMouth(ctx: CanvasRenderingContext2D, h: GullHead): void {
  if (h.gape < 0.03) return;
  const jaw = [0, 0.4, 0.8, 1].map((u) => jawToHead(h, { x: u * 62, y: 0 }));
  const shape = [CORNER, { x: 60, y: 12 }, { x: 88, y: 12 }, ...[...jaw].reverse()];
  const g = ctx.createLinearGradient(CORNER.x, 0, CORNER.x + 70, 0);
  g.addColorStop(0, '#1a0a0a');
  g.addColorStop(0.5, '#4a1d1a');
  g.addColorStop(1, '#7a332c');
  fillShape(ctx, shape, g);
  softLine(ctx, [{ x: 42, y: 12.5 }, { x: 70, y: 12.5 }, { x: 88, y: 13 }], 4, '#e6b842', 0.8, 2);
  softLine(ctx, [0.25, 0.55, 0.9].map((u) => jawToHead(h, { x: u * 62, y: -3 })), 4, '#d9a836', 0.75, 2);
}

const FLESH = '#eba43c';

/**
 * The gape: the fleshy corner both mandibles open from, back under the eye.
 * Shut, a yellow-orange line of skin running from the bill into the face (the
 * commissure); open, its skin stretches across the V and rounds its crotch.
 */
export function paintGape(ctx: CanvasRenderingContext2D, h: GullHead, boil: number): void {
  const j = (x: number, y: number): { x: number; y: number } => jawToHead(h, { x, y });
  const open = Math.min(1, h.gape / 0.5);
  if (open > 0.02) {
    // Skin stretched across the V's crotch: its free edge curves in towards the corner.
    const a = { x: 34, y: 12.4 };
    const b = j(12, 0.8);
    const mid = { x: CORNER.x + 0.62 * ((a.x + b.x) / 2 - CORNER.x), y: CORNER.y + 0.62 * ((a.y + b.y) / 2 - CORNER.y) };
    const free = [0, 0.25, 0.5, 0.75, 1].map((u) => ({
      x: (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * mid.x + u * u * b.x,
      y: (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * mid.y + u * u * b.y,
    }));
    const web = [{ x: 16, y: 11 }, ...free, j(2, 1.4), { x: 16, y: 13.6 }];
    const g = ctx.createRadialGradient(CORNER.x, CORNER.y, 1, CORNER.x, CORNER.y, 13);
    g.addColorStop(0, '#c4532c');
    g.addColorStop(0.55, '#e3863a');
    g.addColorStop(1, '#f1b04a');
    fillShape(ctx, web, g, open);
    softLine(ctx, free.map((q) => ({ x: q.x + (CORNER.x - q.x) * 0.18, y: q.y + (CORNER.y - q.y) * 0.18 })), 1.6, '#ffd890', 0.6 * open, 1);
    inkLine(ctx, free, 0.9, 0.55 * open, boil);
  }
  // The lips of skin along both cutting edges near the corner.
  // Shut, only a thin fleshy line where the mandibles meet, running a little way back into the face.
  const w = 1.2 + 3 * open;
  taper(ctx, [{ x: 19, y: 12.3 }, { x: 24, y: 12.1 }, { x: 30, y: 12.1 }], 0.6 * w, w, FLESH, 0.5 + 0.5 * open);
  if (open > 0.02) taper(ctx, [j(0, 0.6), j(5, 0.4), j(12, 0)], w, 0.4 * w, FLESH, open);
  inkLine(ctx, [{ x: 15, y: 13.2 }, { x: 19, y: 13 }, CORNER, { x: 27, y: 12.9 }], 0.8, 0.35 + 0.25 * open, boil);
}
