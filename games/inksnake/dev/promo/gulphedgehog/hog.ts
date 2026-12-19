import { HEDGEHOG_ART } from '../../../src/art/chapters/heathHedgehog';
import { bakeSprite, drawSprite, type Sprite } from '../sprites';
import { BALL_ART } from './ballArt';
import { HOG_SCALE, type HogPose, MANTLE_BACK } from './story';

export interface HogCast {
  readonly walk0: Sprite;
  readonly walk1: Sprite;
  readonly ball: Sprite;
}

export function bakeHog(): HogCast {
  return {
    walk0: bakeSprite(HEDGEHOG_ART, 'walk0', 7, 500),
    walk1: bakeSprite(HEDGEHOG_ART, 'walk1', 7, 500),
    ball: bakeSprite(BALL_ART, 'ball', 7, 520),
  };
}

/** Where a hedgehog's mantle centre is, for a pose (its origin is MANTLE_BACK art units ahead of it). */
export function mantleCentre(p: HogPose): { x: number; y: number } {
  const r = p.facing;
  return { x: p.x - Math.cos(r) * MANTLE_BACK * HOG_SCALE, y: p.y - Math.sin(r) * MANTLE_BACK * HOG_SCALE - p.lift };
}

/** A hedgehog walking, or rolling up (the walker fades into the ball while it spins about its middle). */
export function drawHog(ctx: CanvasRenderingContext2D, cast: HogCast, p: HogPose, boil: number): void {
  const c = mantleCentre(p);
  const k = HOG_SCALE * p.squash;
  const flip = Math.cos(p.facing) < 0 ? -1 : 1;
  if (p.ball < 1) {
    const rot = p.facing + p.spin + p.tilt;
    const origin = { x: c.x + Math.cos(rot) * MANTLE_BACK * k, y: c.y + Math.sin(rot) * MANTLE_BACK * k };
    const sprite = p.step >= 0 && p.step >= 0.5 ? cast.walk1 : cast.walk0;
    drawSprite(ctx, sprite, boil, { x: origin.x, y: origin.y, scale: k, rotation: rot, flip, alpha: 1 - p.ball });
  }
  if (p.ball > 0) drawSprite(ctx, cast.ball, boil, { x: c.x, y: c.y, scale: k, rotation: p.spin, alpha: p.ball });
}
