import { drawGreatWhite } from '../foodchain/art/greatWhite';
import { VIDEO, type Short } from '../short';
import type { Art } from './art/sprites';

/**
 * A preview of the short's painted cut-outs (`?short=octogull&kit`), to judge
 * them against the great white (../foodchain/art/greatWhite.ts): the shark on
 * top, then the grab, the octopus rising, the floating gull and the prize.
 */
export function createOctoGullKit(ctx: CanvasRenderingContext2D, art: Art): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
      g.addColorStop(0, '#bfe0ee');
      g.addColorStop(1, '#2c6f86');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawGreatWhite(ctx, 540, 230, 800, 0, seconds, { jaw: 0.2 });
      ctx.drawImage(art.grab, 20, 420, art.grab.width * 0.62, art.grab.height * 0.62);
      ctx.drawImage(art.rise, 560, 420, art.rise.width * 0.62, art.rise.height * 0.62);
      ctx.drawImage(art.gull, 40, 960, art.gull.width * 0.62, art.gull.height * 0.62);
      ctx.drawImage(art.hold, 520, 900, art.hold.width * 0.62, art.hold.height * 0.62);
      ctx.drawImage(art.snatch, 20, 1300, art.snatch.width * 0.5, art.snatch.height * 0.5);
      ctx.drawImage(art.photographer, 560, 1300, art.photographer.width * 0.5, art.photographer.height * 0.5);
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
