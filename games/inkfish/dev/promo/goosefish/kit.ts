import { drawGreatWhite } from '../foodchain/art/greatWhite';
import type { Short } from '../short';
import { drawPainting, type ArtKey, type Paintings } from './art/paintings';

/**
 * A preview of the short's painted figures (`?short=goosefish&kit`), to judge
 * them against the great white (../foodchain/art/greatWhite.ts) side by side:
 * the great white on top, then every cut-out on a plain wash.
 */
const GRID: readonly (readonly [ArtKey, number, number, number])[] = [
  ['gulp', 300, 620, 0.26],
  ['lunge', 800, 640, 0.36],
  ['rest', 280, 900, 0.4],
  ['grumpy', 780, 960, 0.4],
  ['binoculars', 280, 1180, 0.42],
  ['holder', 780, 1440, 0.36],
  ['haulers', 280, 1560, 0.3],
  ['boat', 560, 1800, 0.4],
  ['dkFloat', 120, 1700, 0.16],
  ['dkFly', 980, 1100, 0.16],
  ['dkSurprised', 980, 1300, 0.16],
  ['dkSwim', 980, 1680, 0.16],
];

export function createGoosefishKit(ctx: CanvasRenderingContext2D, art: Paintings): Short {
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
      for (const [key, x, y, k] of GRID) drawPainting(ctx, art, { key, x, y, k });
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
