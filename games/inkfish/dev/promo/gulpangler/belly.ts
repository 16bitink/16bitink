import { C, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import type { Pose } from '../chain';
import { drawSwimmer, pointOn, type SwimLook } from '../gape/swimmer';
import type { Pt } from '../gulplobster/shell';
import { ramp, VIDEO } from '../short';
import type { Sprite } from '../sprites';
import { drawBody, drawEye, drawPectoral, drawTail, type AnglerArt, NOSE_X } from './angler';
import { drawBellyLight } from './lure';

/** How strongly the seadevil shows through the stretched skin. */
const SHOW = 0.42;

export interface BellyLayers {
  /** The seadevil is painted here, then cut to the viper's silhouette. */
  readonly paint: CanvasRenderingContext2D;
  readonly mask: CanvasRenderingContext2D;
}

export function makeBellyLayers(): BellyLayers {
  const make = (): CanvasRenderingContext2D => {
    const c = document.createElement('canvas');
    c.width = VIDEO.width;
    c.height = VIDEO.height;
    return c.getContext('2d')!;
  };
  return { paint: make(), mask: make() };
}

/** Where the belly is on screen: its middle, its half-length and half-depth, and its angle. */
function bellyOn(viper: Sprite, you: Pose, look: SwimLook): { readonly centre: Pt; readonly long: number; readonly half: number; readonly angle: number } | null {
  const b = look.belly;
  if (!b) return null;
  const a = ANATOMY.viperfish;
  const x0 = xAt(a, b.at + b.width * 0.4);
  const x1 = xAt(a, b.at - b.width * 0.4);
  const cx = (x0 + x1) / 2;
  const rx = Math.abs(x1 - x0) / 2;
  const cy = C + a.hh * 0.22;
  const ry = a.hh * 0.66;
  const at = (x: number, y: number): Pt => pointOn(viper, you, look, { x, y });
  const top = at(cx, cy - ry);
  const bottom = at(cx, cy + ry);
  const front = at(cx + rx, cy);
  const back = at(cx - rx, cy);
  return {
    centre: at(cx, cy),
    half: Math.hypot(bottom.x - top.x, bottom.y - top.y) / 2,
    long: Math.hypot(front.x - back.x, front.y - back.y) / 2,
    angle: Math.atan2(front.y - back.y, front.x - back.x),
  };
}

/**
 * The swallowed seadevil, seen faintly through the stretched skin (a dark
 * ball, its eye shut), with a sheen over it; and its light, shining out
 * through the belly by `glow`.
 */
export function drawBellyAngler(
  ctx: CanvasRenderingContext2D, layers: BellyLayers, art: AnglerArt, viper: Sprite, you: Pose, look: SwimLook, boil: number, fade: number, glow: number,
): void {
  const on = bellyOn(viper, you, look);
  if (!on || !look.belly) return;
  const show = fade * ramp(look.belly.size, 0.15, 0.7);
  const { paint, mask } = layers;
  if (show > 0.01) {
    mask.setTransform(1, 0, 0, 1, 0, 0);
    mask.clearRect(0, 0, VIDEO.width, VIDEO.height);
    drawSwimmer(mask, viper, you, boil, { ...look, part: 'body' });
    paint.clearRect(0, 0, VIDEO.width, VIDEO.height);
    paint.save();
    paint.translate(on.centre.x, on.centre.y);
    // Folded in nose first, facing the way the viper swims; the tail tucked round.
    paint.rotate(on.angle);
    const k = Math.min((2 * on.long) / NOSE_X, (2 * on.half) / 300) * 1.04;
    paint.scale(k, k);
    paint.translate(-270, 0);
    drawTail(paint, -0.5, boil);
    drawBody(paint, art, boil);
    drawPectoral(paint, 0.3, boil);
    drawEye(paint, { turn: 0, wide: 0, shut: 1 }, boil);
    paint.restore();
    cut(paint, mask, on.centre, on.angle, on.long * 1.08, on.half * 1.02);
    ctx.save();
    ctx.globalAlpha = SHOW * show;
    ctx.drawImage(paint.canvas, 0, 0);
    ctx.restore();

    // The stretched skin's sheen over it, high on the belly.
    paint.clearRect(0, 0, VIDEO.width, VIDEO.height);
    const lit = { x: on.centre.x + Math.cos(on.angle + 1.9) * on.half * 0.55, y: on.centre.y + Math.sin(on.angle + 1.9) * on.half * 0.55 };
    const g = paint.createRadialGradient(lit.x, lit.y, 0, lit.x, lit.y, on.half * 1.3);
    g.addColorStop(0, 'rgba(232,240,255,0.5)');
    g.addColorStop(0.5, 'rgba(232,240,255,0.16)');
    g.addColorStop(1, 'rgba(232,240,255,0)');
    paint.fillStyle = g;
    paint.fillRect(0, 0, VIDEO.width, VIDEO.height);
    cut(paint, mask, on.centre, on.angle, on.long * 1.08, on.half * 1.02);
    ctx.save();
    ctx.globalAlpha = 0.5 * show;
    ctx.drawImage(paint.canvas, 0, 0);
    ctx.restore();
  }
  // The lure inside, up by the swallowed face: the glow through the skin.
  if (glow > 0.01) {
    const face = { x: on.centre.x + Math.cos(on.angle) * on.long * 0.3, y: on.centre.y + Math.sin(on.angle) * on.long * 0.3 };
    drawBellyLight(ctx, face, on.long * 0.95, 0.62 * glow);
  }
}

/** Keeps only what lies inside the viper and the belly, softly faded at the belly's edge. */
function cut(paint: CanvasRenderingContext2D, mask: CanvasRenderingContext2D, centre: Pt, angle: number, rx: number, ry: number): void {
  paint.save();
  paint.globalCompositeOperation = 'destination-in';
  paint.drawImage(mask.canvas, 0, 0);
  paint.translate(centre.x, centre.y);
  paint.rotate(angle);
  paint.scale(rx, ry);
  const g = paint.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.78, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  paint.fillStyle = g;
  paint.fillRect(-2, -2, 4, 4);
  paint.restore();
}
