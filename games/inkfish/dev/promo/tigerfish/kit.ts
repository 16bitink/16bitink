import { drawGreatWhite } from '../foodchain/art/greatWhite';
import type { Short } from '../short';
import { drawSwallow } from './art/swallow';
import { drawTigerfish } from './art/tigerfish';

/**
 * A preview of the short's painted animals (`?short=tigerfish&kit`), to judge
 * them against the great white (../foodchain/art/greatWhite.ts) side by side:
 * the great white on top, the tigerfish shut and gaping, the swallow flying
 * and with its wings held up, all on a plain wash.
 */
export function createTigerfishKit(ctx: CanvasRenderingContext2D): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, 1920);
      g.addColorStop(0, '#e9dcc0');
      g.addColorStop(1, '#bcd3d6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1080, 1920);
      drawGreatWhite(ctx, 540, 200, 760, 0, seconds, { jaw: 0.2 });
      drawTigerfish(ctx, { x: 520, y: 640, k: 0.9, tilt: 0, jaw: 0, sweep: Math.sin(seconds * 4) * 0.2, wet: 0 });
      drawTigerfish(ctx, { x: 520, y: 1000, k: 0.9, tilt: 0.12, jaw: 0.55, sweep: 0, wet: 1 });
      drawSwallow(ctx, { x: 300, y: 1450, k: 3.2, rot: 0, face: 1, flap: seconds * 9, spread: 0, fan: 0.4 });
      drawSwallow(ctx, { x: 760, y: 1500, k: 3.2, rot: -0.5, face: -1, flap: 0, spread: 1, fan: 0.8 });
      drawSwallow(ctx, { x: 300, y: 1760, k: 3.2, rot: 0.1, face: 1, flap: -Math.PI / 2, spread: 0, fan: 0.2 });
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
