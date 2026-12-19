import { HONEY_BADGER_ART } from '../../../src/art/chapters/jungleCrittersBadger';
import { bakeSprite, type Sprite } from '../sprites';
import { type BadgerState, BD_K } from './story';

/**
 * The honey badger, from above, by the game's own art
 * (chapters/jungleCrittersBadger.ts): black with the silver mantle, the
 * forefeet's long pale claws. It faces +x as drawn; facing the python it is
 * mirrored (so the light stays on its upper side) rather than turned over.
 */
export type BadgerPose = BadgerState['pose'];
const POSES: readonly BadgerPose[] = ['stand', 'walk0', 'walk1', 'run0', 'run1', 'bite'];

export type BadgerCast = Readonly<Record<BadgerPose, Sprite>>;

export function bakeBadger(): BadgerCast {
  const out = {} as Record<BadgerPose, Sprite>;
  POSES.forEach((p, i) => {
    out[p] = bakeSprite(HONEY_BADGER_ART, p, 4, 700 + i * 13);
  });
  return out;
}

export function drawBadger(ctx: CanvasRenderingContext2D, cast: BadgerCast, b: BadgerState, boil: number): void {
  const sprite = cast[b.pose];
  const canvas = sprite.frames[boil % sprite.frames.length]!;
  const facingLeft = Math.cos(b.rot) < 0;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(facingLeft ? b.rot - Math.PI : b.rot);
  ctx.scale((facingLeft ? -1 : 1) * BD_K * b.stretch, BD_K / Math.sqrt(b.stretch));
  const half = sprite.frame / 2;
  ctx.drawImage(canvas, -half, -half, sprite.frame, sprite.frame);
  ctx.restore();
}
