import type { Pt } from '../../../../src/art/pen';
import { drawGrown } from '../../crows/art/people';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { fillShape, inkLine, within } from '../../pelican/art/ink';
import { paintCrumbs } from './park';

/**
 * The people in the short: the photographer on the path (the crows short's
 * painted grown-up, in profile, a camera held up in both hands), and a hand
 * reaching in with breadcrumbs.
 */

const SKIN = ['#f6d6b6', '#e4ae86', '#b98058'] as const;

/** A camera body with a big lens, `s` px per unit, the lens pointing +x. */
function paintCamera(ctx: CanvasRenderingContext2D, at: Pt, s: number, flash: number, boil: number): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(s, s);
  const body = smoothLoop([{ x: -60, y: -34 }, { x: -20, y: -36 }, { x: -12, y: -52 }, { x: 18, y: -52 }, { x: 26, y: -36 }, { x: 50, y: -34 }, { x: 54, y: 30 }, { x: -60, y: 32 }], 3);
  const g = ctx.createLinearGradient(0, -52, 0, 32);
  g.addColorStop(0, '#5a5e66');
  g.addColorStop(0.35, '#2a2c32');
  g.addColorStop(1, '#141518');
  fillShape(ctx, body, g);
  within(ctx, body, () => {
    softLine(ctx, [{ x: -56, y: -30 }, { x: 48, y: -30 }], 4, '#9aa0aa', 0.6, 2);
    dab(ctx, -40, 8, 20, '70,74,82', 0.5);
  });
  inkLine(ctx, body, 1.4, 0.9, boil, true);
  // The lens barrel, rings and glass.
  const lens = [{ x: 50, y: -24 }, { x: 108, y: -26 }, { x: 108, y: 22 }, { x: 50, y: 20 }];
  const l = ctx.createLinearGradient(0, -26, 0, 22);
  l.addColorStop(0, '#4c5058');
  l.addColorStop(0.4, '#1c1d22');
  l.addColorStop(1, '#0c0c0f');
  fillShape(ctx, lens, l);
  for (const x of [66, 84, 100]) softLine(ctx, [{ x, y: -24 }, { x, y: 20 }], 3, '#6c717c', 0.7, 1);
  inkLine(ctx, lens, 1.3, 0.9, boil, true);
  const glass = smoothLoop([{ x: 108, y: -24 }, { x: 113, y: -2 }, { x: 108, y: 20 }, { x: 104, y: -2 }], 4);
  fillShape(ctx, glass, '#2b4a6e');
  dab(ctx, 109, -10, 5, '200,230,255', 0.8);
  if (flash > 0.01) {
    dab(ctx, -4, -46, 90 * flash, '255,252,236', 0.9 * flash);
    dab(ctx, -4, -46, 30, '255,255,255', flash);
  }
  ctx.restore();
}

/** The photographer, feet at x,y, facing right, `k` px per unit (1000 units tall). */
export function drawPhotographer(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, step: number, walk: number, flash: number, boil: number): void {
  drawGrown(ctx, { x, y, k, face: 1, coat: ['#5f6f86', '#2f3a4c'], legs: ['#4c4a52', '#25242a'], shoe: '#2a221e', hair: '#5a3a26', step, walk, phone: true, bag: undefined }, boil);
  paintCamera(ctx, { x: x + 186 * k, y: y - 660 * k }, k * 1.05, flash, boil);
}

/**
 * A hand reaching in from the right with breadcrumbs on its palm (screen px):
 * a coat sleeve, the wrist, the cupped palm turned up, four fingers and the
 * thumb, tipped by `tip` to let the crumbs go. `at` is the middle of the palm.
 */
export function drawFeedingHand(ctx: CanvasRenderingContext2D, at: Pt, s: number, tip: number, crumbsLeft: number, boil: number): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(-0.08 - 0.32 * tip);
  ctx.scale(s, s);
  // The sleeve, running off to the right.
  const sleeve = [{ x: 120, y: -70 }, { x: 600, y: -110 }, { x: 600, y: 120 }, { x: 118, y: 74 }];
  const c = ctx.createLinearGradient(0, -100, 0, 120);
  c.addColorStop(0, '#7d8ea8');
  c.addColorStop(0.5, '#5f6f86');
  c.addColorStop(1, '#2f3a4c');
  fillShape(ctx, sleeve, c);
  within(ctx, sleeve, () => {
    softLine(ctx, [{ x: 160, y: -20 }, { x: 300, y: -10 }, { x: 600, y: -30 }], 14, '#2f3a4c', 0.4, 4);
    softLine(ctx, [{ x: 140, y: -60 }, { x: 600, y: -96 }], 10, '#a6b4c8', 0.4, 3);
  });
  inkLine(ctx, sleeve.slice(0, 2), 1.6, 0.8, boil);
  inkLine(ctx, sleeve.slice(2), 1.6, 0.8, boil);
  inkLine(ctx, [sleeve[3]!, sleeve[0]!], 1.6, 0.8, boil);
  // Wrist and cupped palm, seen from the thumb side and a little above.
  const palm = smoothLoop([
    { x: 124, y: -48 }, { x: 40, y: -40 }, { x: -40, y: -28 }, { x: -92, y: -14 }, { x: -104, y: 10 }, { x: -80, y: 34 }, { x: 0, y: 48 }, { x: 80, y: 50 }, { x: 126, y: 46 },
  ], 5);
  const g = ctx.createLinearGradient(0, -48, 0, 50);
  g.addColorStop(0, SKIN[0]);
  g.addColorStop(0.55, SKIN[1]);
  g.addColorStop(1, SKIN[2]);
  fillShape(ctx, palm, g);
  within(ctx, palm, () => {
    // The hollow of the palm, the heel's round, a crease.
    dab(ctx, -10, -18, 60, '214,150,112', 0.45);
    dab(ctx, 80, 30, 40, '186,120,88', 0.35);
    softLine(ctx, [{ x: -60, y: -6 }, { x: 0, y: 4 }, { x: 60, y: -10 }], 3, '#b0745a', 0.5, 2);
  });
  inkLine(ctx, palm, 1.5, 0.8, boil, true);
  // The crumbs heaped in the palm.
  if (crumbsLeft > 0.02) paintCrumbs(ctx, -10, -24, 50 * crumbsLeft, Math.round(4 + 12 * crumbsLeft), 9, 17);
  // Four fingers curling up at the far edge, the thumb along the near side.
  const fingers: readonly (readonly [number, number, number])[] = [[-96, -6, 1], [-100, 12, 0.96], [-92, 28, 0.9], [-76, 40, 0.78]];
  fingers.forEach(([fx, fy, l], i) => {
    const pts = [{ x: fx + 10, y: fy }, { x: fx - 34 * l, y: fy - 10 - i * 2 }, { x: fx - 56 * l, y: fy - 34 }];
    taper(ctx, pts, 26, 18, i % 2 ? SKIN[1] : SKIN[0], 1);
    taper(ctx, pts.map((p) => ({ x: p.x + 2, y: p.y - 4 })), 8, 5, '#fbe4cc', 0.6);
    inkLine(ctx, pts.map((p) => ({ x: p.x, y: p.y + 12 })), 1.2, 0.6, boil);
    fillShape(ctx, smoothLoop([{ x: pts[2]!.x - 8, y: pts[2]!.y - 2 }, { x: pts[2]!.x + 2, y: pts[2]!.y - 9 }, { x: pts[2]!.x + 7, y: pts[2]!.y + 2 }], 3), '#f3cdbd');
  });
  const thumb = [{ x: 60, y: -44 }, { x: 0, y: -66 }, { x: -44, y: -62 }];
  taper(ctx, thumb, 34, 22, SKIN[0], 1);
  taper(ctx, thumb.map((p) => ({ x: p.x, y: p.y - 6 })), 10, 6, '#fff0dc', 0.6);
  inkLine(ctx, [{ x: 60, y: -58 }, { x: 0, y: -80 }, { x: -50, y: -76 }, { x: -58, y: -62 }, { x: -44, y: -50 }], 1.4, 0.8, boil);
  fillShape(ctx, smoothLoop([{ x: -52, y: -72 }, { x: -38, y: -76 }, { x: -34, y: -64 }, { x: -48, y: -60 }], 3), '#f3cdbd');
  ctx.restore();
}
