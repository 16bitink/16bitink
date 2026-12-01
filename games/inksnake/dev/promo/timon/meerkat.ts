import { bakeSprite, drawSprite, type Sprite } from '../sprites';
import { GROUND, MEERKAT_BODY, RIGS } from './meerkatBody';
import { MEERKAT_HEAD } from './meerkatHead';

/**
 * The meerkat for "Timon was a meerkat…": the meerkat short's painted
 * meerkat (copied into meerkatBody.ts and meerkatHead.ts), baked once in
 * its sentry pose, bolt upright on its hind feet, its head drawn on at the
 * rig's neck, as meerkat/actors.ts does.
 */
export interface MeerkatArt {
  readonly body: Sprite;
  readonly head: Sprite;
}

/** The head as painted, against the body: a little bigger than drawn (meerkat/actors.ts). */
const HEAD_K = 1.12;

export function bakeMeerkat(): MeerkatArt {
  return { body: bakeSprite(MEERKAT_BODY, 'stand', 2.6, 710), head: bakeSprite(MEERKAT_HEAD, 'shut', 5, 800) };
}

/** The standing meerkat with its feet at (x, y), `scale` screen px per art unit, facing right (or left if mirrored). */
export function drawMeerkat(ctx: CanvasRenderingContext2D, art: MeerkatArt, boil: number, x: number, y: number, scale: number, mirror: boolean, nod = 0): void {
  const flip = mirror ? -1 : 1;
  const oy = y - GROUND * scale;
  drawSprite(ctx, art.body, boil, { x, y: oy, scale, rotation: mirror ? Math.PI : 0, flip });
  const neck = RIGS.stand.neck;
  const a = mirror ? Math.PI - (neck.tilt + nod) : neck.tilt + nod;
  drawSprite(ctx, art.head, boil, { x: x + neck.x * scale * flip, y: oy + neck.y * scale, scale: scale * HEAD_K, rotation: a, flip });
}
