import { drawGreatWhite } from '../foodchain/art/greatWhite';
import { VIDEO, type Short } from '../short';
import { BLACK_BACK, drawGull, type GullPose, HERRING } from './art/gull';
import { drawRabbit, drawRabbitStretched } from './art/rabbit';
import { HOOK_HEAD, mealFor, REST_HEAD } from './poses';

/**
 * A preview of the short's painted animals (`?short=gullrabbit&kit`), to judge
 * them against the great white (../foodchain/art/greatWhite.ts): the shark on
 * top, the gull standing beside a herring gull, the frame-1 swallow, a sitting
 * rabbit and the stretched rabbit on its own.
 */
export function createGullRabbitKit(ctx: CanvasRenderingContext2D): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      const boil = Math.floor(seconds * 8) % 3;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
      g.addColorStop(0, '#bfe0ee');
      g.addColorStop(1, '#a9cf7a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawGreatWhite(ctx, 540, 230, 800, 0, seconds, { jaw: 0.2 });
      const stand: GullPose = { x: 330, y: 820, k: 0.95, face: 1, lean: 0, head: REST_HEAD, depth: null, crop: 0, puff: 0 };
      drawGull(ctx, { ...stand, x: 880, k: 0.7 }, boil, HERRING);
      drawGull(ctx, stand, boil, BLACK_BACK);
      const hook: GullPose = { x: 420, y: 1560, k: 1.25, face: 1, lean: 0, head: HOOK_HEAD, depth: 105, crop: 0, puff: 0 };
      drawGull(ctx, hook, boil, BLACK_BACK, { meal: mealFor(hook.head, 105, boil, 0.8, -0.8) });
      drawRabbit(ctx, { x: 860, y: 1180, k: 1.2, face: -1, nibble: 0, alert: 1 }, boil);
      drawRabbit(ctx, { x: 860, y: 1420, k: 1.0, face: 1, nibble: 1, alert: 0 }, boil);
      ctx.save();
      ctx.translate(700, 1700);
      ctx.scale(1.2, 1.2);
      drawRabbitStretched(ctx, boil, 0.8, -0.8);
      ctx.restore();
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
