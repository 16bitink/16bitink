import { dab, turn } from '../../seal/art/paint';
import { paintGape, paintLowerBill, paintMouth, paintUpperBill } from './gullBill';
import { paintBody, paintFlank, paintLeg } from './gullBody';
import { paintChinCap, paintEye, paintFaceLines, paintHeadNeck } from './gullHead';
import { BLACK_BACK, DROP, dropped, type GullPose, HINGE, HIP_PIVOT, jawToHead, mealRegion, type Palette } from './gullRig';
import { paintWing } from './gullWing';

export * from './gullRig';

/**
 * The great black-backed gull (the biggest gull), painted to the bar of
 * ../../foodchain/art/greatWhite.ts and ../../pelican/art/pelican.ts. The
 * parts: ./gullRig.ts (poses, geometry), ./gullHead.ts (the head and neck as
 * one silhouette, the eye under its heavy brow), ./gullBill.ts (the heavy
 * hooked bill with the red gonys spot), ./gullWing.ts (the folded wing with
 * its white crescents and the black primaries) and ./gullBody.ts (the white
 * body and the pink webbed feet).
 *
 * The same bird drawn with a pale grey back (`HERRING`) is a herring gull,
 * the everyday seagull, for scale.
 */

export interface GullExtras {
  /** Drawn in the head's frame, inside the meal region, between the mouth's lining and the jaws. */
  readonly meal?: (ctx: CanvasRenderingContext2D) => void;
}

/** Runs `paint` in the body's frame (dropped, tipped by the lean about the hips). */
function inBody(ctx: CanvasRenderingContext2D, p: GullPose, paint: () => void): void {
  ctx.save();
  ctx.translate(HIP_PIVOT.x, HIP_PIVOT.y);
  ctx.rotate(p.lean);
  ctx.translate(-HIP_PIVOT.x, -HIP_PIVOT.y);
  paint();
  ctx.restore();
}

/** The painted gull, placed. */
export function drawGull(ctx: CanvasRenderingContext2D, p: GullPose, boil: number, pal: Palette = BLACK_BACK, extras: GullExtras = {}): void {
  const h = p.head;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.face * p.k, p.k);
  dab(ctx, -40, 4, 200, '30,50,25', 0.28);
  const hips = [{ x: 16, y: -168 }, { x: -14, y: -168 }].map((q) => turn(q, HIP_PIVOT, p.lean)).map(dropped);
  paintLeg(ctx, hips[1]!, { x: -20, y: 0 }, boil, true);
  ctx.save();
  ctx.translate(0, DROP);
  // The head and neck first, so the body covers the neck's root; the face's details go on last.
  paintHeadNeck(ctx, p, boil);
  inBody(ctx, p, () => {
    paintBody(ctx, p, boil);
    paintWing(ctx, pal, boil);
    paintFlank(ctx, p, boil);
  });
  ctx.restore();
  paintLeg(ctx, hips[0]!, { x: 10, y: 0 }, boil, false);
  ctx.save();
  ctx.translate(h.x, h.y + DROP);
  ctx.rotate(h.a);
  paintMouth(ctx, h);
  if (extras.meal) {
    ctx.save();
    mealRegion(ctx, h);
    ctx.clip();
    extras.meal(ctx);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(HINGE.x, HINGE.y);
  ctx.rotate(h.gape);
  paintLowerBill(ctx, h.gape, boil);
  ctx.restore();
  paintChinCap(ctx, h, boil);
  paintGape(ctx, h, boil);
  paintFaceLines(ctx, h, boil);
  paintEye(ctx, pal, h.squint, boil);
  paintUpperBill(ctx, boil);
  ctx.restore();
  ctx.restore();
}

/**
 * Only the bill, placed as `drawGull` places it: painted again over a colour
 * grade (at the caller's alpha) so a cold, drained shot keeps a yellow bill.
 */
export function drawGullBill(ctx: CanvasRenderingContext2D, p: GullPose, boil: number): void {
  const h = p.head;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.face * p.k, p.k);
  ctx.translate(h.x, h.y + DROP);
  ctx.rotate(h.a);
  // Only what shows of the bill: in front of the upper's feathered base and the chin's feather line.
  const line = [jawToHead(h, { x: 26, y: 40 }), jawToHead(h, { x: 22, y: 13 }), jawToHead(h, { x: 16, y: 8 }), jawToHead(h, { x: 10, y: 3.4 }), jawToHead(h, { x: 6, y: -0.4 })];
  ctx.beginPath();
  [{ x: 27, y: -40 }, { x: 160, y: -40 }, { x: 160, y: 80 }, ...line, { x: 24, y: 11 }].forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
  ctx.clip();
  ctx.save();
  ctx.translate(HINGE.x, HINGE.y);
  ctx.rotate(h.gape);
  paintLowerBill(ctx, h.gape, boil);
  ctx.restore();
  paintUpperBill(ctx, boil);
  ctx.restore();
}
