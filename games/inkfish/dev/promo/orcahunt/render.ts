import { makeCanvas } from '../../../src/art/pen';
import { createGameCard } from '../bitecomp/gameCard';
import { drawEndCard } from '../foodchain/inserts';
import type { Short } from '../short';
import { smooth } from '../short';
import { vignette } from '../swallowyou/sea';
import { drawText } from '../swallowyou/text';
import { animals, prepareAnimals } from './art/roster';
import { renderOrcahuntAudio } from './audio';
import { drawCounter, drawHuntCard, drawLock, drawTags } from './hud';
import { drawPanels } from './panels';
import { BEACH } from './scenes/beach';
import { BLUE } from './scenes/blue';
import { CAROUSEL } from './scenes/carousel';
import { HUMPBACK } from './scenes/humpback';
import { ICE } from './scenes/ice';
import type { Scene } from './scenes/kit';
import { OPEN } from './scenes/open';
import { PILOTS } from './scenes/pilots';
import { RUDDER } from './scenes/rudder';
import { SILENT } from './scenes/silent';
import { GANSBAAI, STARBOARD } from './scenes/starboard';
import { GIFT, LINEUP, TWIST } from './scenes/twist';
import { drawStage } from './stage';
import { LAST_WORD_S, T, VIDEO_S } from './timeline';
import { ease, YELLOW_ON_INK } from './ui';

/**
 * Draws "Everything an Orca Hunts… Size Comparison", the twelfth long-form
 * video (script.md has the words, timeline.ts the beats). One stage for the
 * ladder (stage.ts: you, the 25 ft orca and each prey to scale, the camera
 * zooming out step by step; hud.ts, panels.ts and facts.ts over it), and the
 * cut-ins (scenes/): the cold open, the carousel, silent hunting, Starboard
 * and Gansbaai, the beach charge, the ice, the game, the humpbacks, the
 * pilot and sperm whales, the blue whale, the twist, the gift, the rudders,
 * the line-up, the game again and the end card.
 */

const W = 1920;
const H = 1080;
const FADE = 0.4;

const game = createGameCard();

/** The game card, then a mother gray whale's head shoving it aside on "back OFF". */
const GAME_1: Scene = {
  from: T.game - 0.2,
  to: T.step9 - 0.4,
  draw: (ctx, t) => {
    const shove = ease((t - T.backOff) / 0.8);
    ctx.save();
    ctx.translate(-shove * 700, 0);
    game.draw(ctx, t, T.game - 0.2, T.eat9, T.site, 1);
    drawText(ctx, 'FREE · CHAPTER 1', { x: W / 2, y: H - 200, size: 48, maxWidth: 700 }, 700, ease((t - T.site) / 0.3), YELLOW_ON_INK);
    ctx.restore();
    if (shove > 0) animals().gray.draw(ctx, { x: W + 40 - 900 * shove, y: 560, length: 2600, t });
  },
};

const GAME_2: Scene = {
  from: T.start16 - 0.3,
  to: LAST_WORD_S + 0.4,
  draw: (ctx, t) => {
    game.draw(ctx, t, T.start16 - 0.3, T.start16 + 1.2, T.site2 - 0.6, 1);
    drawText(ctx, 'FREE · CHAPTER 1', { x: W / 2, y: H - 200, size: 48, maxWidth: 700 }, 700, ease((t - T.site2 + 0.6) / 0.3), YELLOW_ON_INK);
  },
};

/** In time order: when two overlap, the later one fades in over the earlier. */
export const SCENES: readonly Scene[] = [OPEN, CAROUSEL, SILENT, STARBOARD, GANSBAAI, BEACH, ICE, GAME_1, HUMPBACK, PILOTS, BLUE, TWIST, GIFT, RUDDER, LINEUP, GAME_2];

function drawLadder(ctx: CanvasRenderingContext2D, t: number): void {
  drawStage(ctx, t);
  drawPanels(ctx, t);
  drawTags(ctx, t);
  drawCounter(ctx, t);
  drawHuntCard(ctx, t, ease((t - T.smallest0) / 0.5));
}

export async function createOrcahunt(ctx: CanvasRenderingContext2D): Promise<Short> {
  await prepareAnimals();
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
  const draw = (t: number): void => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const end = smooth((t - GAME_2.to) / FADE);
    if (end >= 1) {
      drawEndCard(ctx, 1);
      ctx.restore();
      return;
    }
    const live = SCENES.filter((s) => t >= s.from && t < s.to + FADE);
    const on = live[live.length - 1];
    if (!on) drawLadder(ctx, t);
    else {
      const under = live.length > 1 ? live[live.length - 2] : undefined;
      const fadeIn = on === OPEN ? 1 : smooth((t - on.from) / FADE);
      const fadeOut = on === GAME_2 ? 1 : 1 - smooth((t - on.to) / FADE);
      if (fadeIn < 1 || fadeOut < 1) {
        if (under) under.draw(ctx, t);
        else drawLadder(ctx, t);
      }
      faded(Math.min(fadeIn, fadeOut), (c) => on.draw(c, t));
    }
    if (on !== GAME_1 && on !== GAME_2) drawLock(ctx, t);
    vignette(ctx, 0.18);
    if (end > 0) drawEndCard(ctx, end);
    ctx.restore();
  };
  return { loopSeconds: VIDEO_S, draw, audio: renderOrcahuntAudio };
}
