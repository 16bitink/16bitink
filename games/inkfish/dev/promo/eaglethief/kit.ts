import { PAPER } from '../../../src/art/pen';
import { VIDEO, type Short } from '../short';
import { drawArt } from './art/birds';
import { drawFranklin } from './art/franklin';

/**
 * A preview of the short's cast (`?short=eaglethief&kit`), all in the game's pen on paper: the eagle with the
 * fish, the screaming osprey, the osprey with the fish, the eagle reaching, the perched eagle, the fish, and
 * Ben Franklin writing and facepalming.
 */
export function createEagleThiefKit(ctx: CanvasRenderingContext2D): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      const boil = Math.floor(seconds * 8) % 3;
      const beat = Math.sin(seconds * Math.PI * 2);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawArt(ctx, 'eagleFish', { x: 300, y: 330, k: 0.62, beat }, boil);
      drawArt(ctx, 'ospreyCry', { x: 800, y: 330, k: 0.62, beat }, boil);
      drawArt(ctx, 'ospreyFish', { x: 280, y: 780, k: 0.75, beat }, boil);
      drawArt(ctx, 'eagleReach', { x: 790, y: 780, k: 0.7, beat }, boil);
      drawArt(ctx, 'eaglePerch', { x: 260, y: 1180, k: 0.75 }, boil);
      drawArt(ctx, 'fish', { x: 780, y: 1150, k: 0.6 }, boil);
      drawFranklin(ctx, { x: 290, y: 1500, scale: 0.85, pose: 'write', turn: 0.4, mood: 'smirk', blink: 0, write: (seconds / 3) % 1, boil });
      drawFranklin(ctx, { x: 800, y: 1500, scale: 0.85, pose: 'palm', turn: -0.2, mood: 'strain', blink: 1, write: 1, boil });
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
