import { makeCanvas } from '../../../src/art/pen';
import { drawEndCard } from '../foodchain/inserts';
import type { Short } from '../short';
import { smooth } from '../short';
import { vignette } from '../swallowyou/sea';
import { prepareOrcas } from './art/sprites';
import { renderOrcapodAudio } from './audio';
import { drawHud } from './hud';
import { SCENES } from './scenes/all';
import { underwater } from './stage';
import { LAST_WORD_S, VIDEO_S } from './timeline';

/**
 * Draws "Your Life as Every Rank in an Orca Pod", the thirteenth long-form
 * video (script.md has the words, timeline.ts the beats). One scene per
 * block of the script (scenes/), cross-faded, with the game HUD over them
 * (hud.ts: the level badge, the AGE bar and its boy/girl fork, LEVEL UP!,
 * the level banners), then the end card 5 s after the last word.
 */

const W = 1920;
const H = 1080;
const FADE = 0.45;

export async function createOrcapod(ctx: CanvasRenderingContext2D): Promise<Short> {
  await prepareOrcas();
  await document.fonts.load('400 80px "Luckiest Guy"');
  if (!document.fonts.check('400 80px "Luckiest Guy"')) throw new Error('orcapod: Luckiest Guy did not load');
  const layer = makeCanvas(W, H).ctx;
  const faded = (alpha: number, paint: (c: CanvasRenderingContext2D) => void): void => {
    if (alpha <= 0) return;
    if (alpha >= 1) return paint(ctx);
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.clearRect(0, 0, W, H);
    paint(layer);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
  };
  const last = SCENES[SCENES.length - 1]!;
  const draw = (t: number): void => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const end = smooth((t - LAST_WORD_S - 0.4) / FADE);
    if (end >= 1) {
      drawEndCard(ctx, 1);
      ctx.restore();
      return;
    }
    const live = SCENES.filter((s) => t >= s.from && t < s.to + FADE);
    const on = live[live.length - 1];
    if (!on) underwater(ctx, t);
    else {
      const under = live.length > 1 ? live[live.length - 2] : undefined;
      const fadeIn = on === SCENES[0] ? 1 : smooth((t - on.from) / FADE);
      const fadeOut = on === last ? 1 : 1 - smooth((t - on.to) / FADE);
      if (fadeIn < 1 || fadeOut < 1) {
        if (under) under.draw(ctx, t);
        else underwater(ctx, t);
      }
      faded(Math.min(fadeIn, fadeOut), (c) => on.draw(c, t));
    }
    vignette(ctx, 0.14);
    drawHud(ctx, t);
    if (end > 0) drawEndCard(ctx, end);
    ctx.restore();
  };
  return { loopSeconds: VIDEO_S, draw, audio: renderOrcapodAudio };
}
