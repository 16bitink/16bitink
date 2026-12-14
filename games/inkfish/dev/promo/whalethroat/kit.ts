import { drawGreatWhite } from '../foodchain/art/greatWhite';
import { VIDEO, type Short } from '../short';
import { type Art, drawCut, drawLunge, pick } from './art';
import { CROWD } from './story';

/**
 * A preview of the short's painted cast (`?short=whalethroat&kit`), to judge them against the great white
 * (../foodchain/art/greatWhite.ts) side by side: the shark on top, the lunging blue whale with its pouch
 * half squashed and full, the sperm whale, the shut blue whale, and the divers, the krill and the hand.
 */
export function createWhaleThroatKit(ctx: CanvasRenderingContext2D, art: Art): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#1d4a72';
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawGreatWhite(ctx, 540, 150, 560, 0, seconds, { jaw: 0.2 });
      const lunge = pick(art, 'lunge');
      for (const [i, pouch] of [0.42, 1].entries()) {
        ctx.save();
        ctx.translate(30 + i * 520, 300);
        ctx.scale(0.25, 0.25);
        drawLunge(ctx, lunge, pouch);
        ctx.restore();
      }
      drawCut(ctx, pick(art, 'sperm'), 540, 640, 1000);
      drawCut(ctx, pick(art, 'blueShut'), 540, 860, 1000);
      CROWD.forEach((s, i) => drawCut(ctx, pick(art, s.key), 100 + (i % 5) * 220, 1080 + Math.floor(i / 5) * 230, 190));
      ['stuck', 'krill', 'hand'].forEach((key, i) => drawCut(ctx, pick(art, key), 180 + i * 360, 1600, 300));
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
