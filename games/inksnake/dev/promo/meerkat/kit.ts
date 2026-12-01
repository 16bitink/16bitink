import { drawSprite } from '../sprites';
import { drawMeerkat, drawScorpion } from './actors';
import type { Cast } from './cast';

/** ?short=meerkat&kit: the meerkat in each pose and head, a pup, and the scorpion's poses, on the frame-1 sand. */
export function drawKit(ctx: CanvasRenderingContext2D, cast: Cast, boil: number): void {
  ctx.drawImage(cast.bg.snip, 0, 0);
  drawMeerkat(ctx, cast, boil, { at: { x: 330, y: 760 }, scale: 1.6, body: 'sit', head: 'bite' });
  drawMeerkat(ctx, cast, boil, { at: { x: 820, y: 760 }, scale: 1.4, body: 'stand', head: 'shut' });
  drawMeerkat(ctx, cast, boil, { at: { x: 300, y: 1080 }, scale: 1.2, body: 'four', head: 'shut' });
  drawMeerkat(ctx, cast, boil, { at: { x: 780, y: 1080 }, scale: 1.2, body: 'dig', head: 'shut' });
  drawMeerkat(ctx, cast, boil, { at: { x: 300, y: 1360 }, scale: 1.1, body: 'pounce', head: 'chomp' });
  drawMeerkat(ctx, cast, boil, { at: { x: 800, y: 1360 }, scale: 1.1, body: 'crouch', head: 'wide', headK: 1.5, pup: true });
  (['shut', 'bite', 'wide', 'grin', 'pupShut', 'pupWide'] as const).forEach((p, i) => drawSprite(ctx, cast.head[p], boil, { x: 100 + i * 176, y: 1500, scale: 1.75 }));
  (['side', 'snipped', 'alarm'] as const).forEach((p, i) => drawScorpion(ctx, cast, boil, { at: { x: 190 + i * 340, y: 1740 }, scale: 2.4, pose: p }));
  drawScorpion(ctx, cast, boil, { at: { x: 980, y: 1860 }, scale: 2.4, pose: 'tip' });
}
