import { drawGreatWhite } from '../foodchain/art/greatWhite';
import { drawOrca, previewSea } from '../foodchain/art/orca';
import { drawBlueWhale } from '../orcawhale/blueWhale';
import { VIDEO, type Short } from '../short';
import type { Props } from './art/props';
import { drawEarth } from './earth';

/**
 * A preview of the short's cast (`?short=orcablue&kit`), to judge the new
 * painted cut-outs against the great white (../foodchain/art/greatWhite.ts):
 * the shark on top, the reused blue whale and orca, the research boat and the
 * amazed scientist, and the little Earth.
 */
export function createOrcaBlueKit(ctx: CanvasRenderingContext2D, props: Props): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      previewSea(ctx, VIDEO.width, VIDEO.height);
      drawGreatWhite(ctx, 540, 200, 700, 0, seconds, { jaw: 0.2 });
      drawBlueWhale(ctx, 540, 520, 1000, 0, seconds, {});
      drawOrca(ctx, 300, 760, 420, 0, seconds, { jaw: 0.2 });
      drawOrca(ctx, 780, 760, 420, Math.PI, seconds, {}, true);
      ctx.drawImage(props.boat, 40, 950, 620, (620 / props.boat.width) * props.boat.height);
      ctx.drawImage(props.scientist, 640, 1000, 420, (420 / props.scientist.width) * props.scientist.height);
      drawEarth(ctx, 200, 1650, 120, 1, seconds);
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
