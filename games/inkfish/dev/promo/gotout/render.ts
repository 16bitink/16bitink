import { makeCanvas } from '../../../src/art/pen';
import { smooth, type Short } from '../short';
import { vignette } from '../swallowyou/sea';
import { renderGotoutAudio } from './audio';
import { H, W } from './contract';
import { drawHud } from './hud';
import { loadScenes } from './scenes/all';
import { sceneClock, SPANS, VIDEO_S } from './timeline';

/**
 * Draws "Swallowed Whole… And They Got Back Out", the fourteenth long-form
 * video (script.md has the words). One scene per block of the script
 * (scenes/s01–s10, cross-faded), under the HUD (hud.ts).
 */

const FADE = 0.3;

export async function createGotout(ctx: CanvasRenderingContext2D): Promise<Short> {
  await document.fonts.load('400 80px "Luckiest Guy"');
  if (!document.fonts.check('400 80px "Luckiest Guy"')) throw new Error('gotout: Luckiest Guy did not load');
  const scenes = await loadScenes();
  const layer = makeCanvas(W, H).ctx;
  const paint = (c: CanvasRenderingContext2D, id: number, t: number): void => {
    c.save();
    scenes.get(id)!.draw(c, sceneClock(id, t));
    c.restore();
  };
  const draw = (t: number): void => {
    const i = Math.max(0, SPANS.filter((s) => t >= s.from).length - 1);
    const on = SPANS[i]!;
    const before = SPANS[i - 1];
    const fade = before ? smooth((t - on.from) / FADE) : 1;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (fade < 1) {
      paint(ctx, before!.id, t);
      layer.setTransform(1, 0, 0, 1, 0, 0);
      layer.clearRect(0, 0, W, H);
      paint(layer, on.id, t);
      ctx.globalAlpha = fade;
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.globalAlpha = 1;
    } else paint(ctx, on.id, t);
    vignette(ctx, 0.14);
    drawHud(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: VIDEO_S, draw, audio: (start) => renderGotoutAudio(scenes, start) };
}
