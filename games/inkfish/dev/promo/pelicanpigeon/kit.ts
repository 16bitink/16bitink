import { drawGreatWhite } from '../foodchain/art/greatWhite';
import { unitPx } from '../pelican/art/ink';
import { drawPigeon } from '../pigeons/art/pigeon';
import { VIDEO, type Short } from '../short';
import { paintClock, paintFeather } from './art/park';
import { drawPelican, gapClip } from './art/pelican';
import { drawFeedingHand, drawPhotographer } from './art/props';
import { HOLD, pouchPigeon, pouchPress } from './story';

/**
 * A preview of the short's painted cast (`?short=pelicanpigeon&kit`), to judge
 * them against the great white (../foodchain/art/greatWhite.ts): the shark on
 * top, the pelican holding the pigeon in its pouch, a pigeon on the ground,
 * the photographer, the feeding hand, the clock and the feather.
 */
export function createPelicanPigeonKit(ctx: CanvasRenderingContext2D): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      const boil = Math.floor(seconds * 8) % 3;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
      g.addColorStop(0, '#bfd3e6');
      g.addColorStop(1, '#a9c48a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawGreatWhite(ctx, 540, 230, 760, 0, seconds, { jaw: 0.2 });
      ctx.save();
      ctx.translate(-120, 0);
      drawPelican(ctx, { x: 900, y: 1060, k: 2.0, face: -1, head: HOLD, lean: 0, step: 0, walk: 0 }, boil, {
        inPouch: (c) => {
          gapClip(c, HOLD);
          drawPigeon(c, pouchPigeon(0, 1, unitPx(c)));
        },
        press: pouchPress(pouchPigeon(0, 1, 1)),
      });
      ctx.restore();
      drawPigeon(ctx, { x: 860, y: 1160, len: 160, face: -1, tone: 0, look: 1 });
      drawPhotographer(ctx, 170, 1900, 0.6, 0, 0, 0, boil);
      drawFeedingHand(ctx, { x: 760, y: 1500 }, 1, 0.2, 1, boil);
      paintClock(ctx, 860, 1760, 120, 0, 22, boil);
      paintFeather(ctx, 560, 1800, 60, 0.3, boil);
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
