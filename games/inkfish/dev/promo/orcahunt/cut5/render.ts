import { makeCanvas } from '../../../../src/art/pen';
import { drawEndCard } from '../../foodchain/inserts';
import type { Short } from '../../short';
import { smooth } from '../../short';
import { vignette } from '../../swallowyou/sea';
import { prepareAnimals } from '../art/roster';
import { TAG_INK, TAGS } from '../facts';
import { drawCounter, drawHuntCard, drawLock } from '../hud';
import { stepAt } from '../ladder';
import { PANELS } from '../panels';
import { drawStage } from '../stage';
import { T } from '../timeline';
import { card, ease, GREEN_ON_INK, PAPER_ON_INK, placedLine, win, YELLOW_ON_INK } from '../ui';
import { renderOrcahunt5Audio } from './audio';
import { GAME, SCENES } from './scenes';
import { full, KEPT_STEPS, reaches, SKIPPED_STEPS, VIDEO_S } from './timeline';

/**
 * Draws the ~4.5-minute cut of "Everything an Orca Hunts… Size Comparison"
 * (cut5/script.md): #12's ladder, HUD and cut-ins at #12's moment for the
 * cut's words (timeline.ts maps the clocks), on a six-step ladder (herring,
 * harbour seal, great white, sea lion, minke, blue whale) with the ice as
 * the bonus hunt; #12's tags, ghosts, cards and sounds only where the cut
 * says their line; HUNT n/6; the cut's own cut-ins where it skips a line
 * one of #12's shows (scenes.ts).
 */

const W = 1920;
const H = 1080;
const FADE = 0.4;

const SKIP = { skip: SKIPPED_STEPS, keep: reaches };

/** The HUNT card's count on the six-step ladder at #12's moment f. */
const huntOf = (f: number): number => KEPT_STEPS.indexOf(stepAt(f, SKIPPED_STEPS)) + 1;

function drawTags(ctx: CanvasRenderingContext2D, f: number): void {
  for (const tg of TAGS) {
    if (f < tg.at || f > tg.until + 0.3 || !reaches(tg.at)) continue;
    placedLine(ctx, tg.place, tg.text, win(f, tg.at, tg.until, 0.25), f, tg.at, tg.stamp, TAG_INK(tg, PAPER_ON_INK, YELLOW_ON_INK, GREEN_ON_INK));
  }
}

function drawPanels(ctx: CanvasRenderingContext2D, f: number): void {
  for (const p of PANELS) {
    const a = win(f, p.from, p.to, 0.3);
    if (a <= 0 || !reaches(p.from)) continue;
    p.draw(ctx, card(ctx, a), f, a);
  }
}

function drawLadder(ctx: CanvasRenderingContext2D, t: number): void {
  const f = full(t);
  drawStage(ctx, f, SKIP);
  drawPanels(ctx, f);
  drawTags(ctx, f);
  drawCounter(ctx, f, SKIPPED_STEPS);
  drawHuntCard(ctx, f, ease((f - T.smallest0) / 0.5), `HUNT ${huntOf(f)}/${KEPT_STEPS.length}`);
}

export async function createOrcahunt5(ctx: CanvasRenderingContext2D): Promise<Short> {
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
  const open = SCENES[0]!;
  const draw = (t: number): void => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const end = smooth((t - GAME.to) / FADE);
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
      const fadeIn = on === open ? 1 : smooth((t - on.from) / FADE);
      const fadeOut = on === GAME ? 1 : 1 - smooth((t - on.to) / FADE);
      if (fadeIn < 1 || fadeOut < 1) {
        if (under) under.draw(ctx, t);
        else drawLadder(ctx, t);
      }
      faded(Math.min(fadeIn, fadeOut), (c) => on.draw(c, t));
    }
    if (on !== GAME) drawLock(ctx, full(t));
    vignette(ctx, 0.18);
    if (end > 0) drawEndCard(ctx, end);
    ctx.restore();
  };
  return { loopSeconds: VIDEO_S, draw, audio: renderOrcahunt5Audio };
}
