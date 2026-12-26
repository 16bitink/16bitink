import { CAPTION_FONT, drawTextLine, PAPER_ON_DARK } from '../captions';
import { withCredit } from '../credit';
import { type Short, VIDEO } from '../short';
import { boilAt, type Strip } from '../sprites';
import { type ArmadilloCast, bakeArmadillo, drawArmadillo, drawArmadilloShadow, drawLegs } from './armadilloDraw';
import { renderGulpArmadilloAudio } from './audio';
import { bakeBoa, type BoaCast, drawBoa } from './boa';
import { inWorld, viewAt } from './camera';
import { drawDust } from './dust';
import { drawBoaShadow, drawPops, drawSparks, drawSpeedLines, shakeAt } from './effects';
import { mealPose } from './pose';
import { drawRuler, drawRulerLabel } from './ruler';
import { drawScene, paintScene } from './scene';
import { LOOP_S, phaseAt, rimAt, wrap } from './story';
import { bakeTail, drawTail } from './tail';
import { type Caption, captionAlpha, CAPTIONS, CREDIT } from './words';

/** Draws the boa and armadillo short (story.ts has the beats). */
interface Cast {
  readonly scene: HTMLCanvasElement;
  readonly boa: BoaCast;
  readonly tail: Strip;
  readonly armadillo: ArmadilloCast;
}

const CAPTION_WIDTH = 960;

function drawCaption(ctx: CanvasRenderingContext2D, c: Caption, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.font = `700 ${c.size}px ${CAPTION_FONT}`;
  const widest = Math.max(...c.lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  const size = Math.min(c.size, (c.size * CAPTION_WIDTH) / widest);
  c.lines.forEach((line, i) => drawTextLine(ctx, line, VIDEO.width / 2, c.y + i * size, size, 700, alpha));
}

function drawActors(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const meal = mealPose(t);
  const free = phaseAt(t) === 'air';
  drawBoaShadow(ctx, t);
  if (meal) drawArmadilloShadow(ctx, meal);
  drawRuler(ctx, t);
  drawBoa(ctx, cast.boa, t, boil, () => {
    if (meal && !free) drawArmadillo(ctx, cast.armadillo, meal, boil);
  }, (clip) => {
    if (meal && !free) drawLegs(ctx, cast.armadillo, meal, boil, rimAt(t) ?? -1000, clip);
  });
  if (meal && free) {
    drawLegs(ctx, cast.armadillo, meal, boil, -1000, () => undefined);
    drawArmadillo(ctx, cast.armadillo, meal, boil);
  }
  drawTail(ctx, cast.tail, t, boil);
  drawDust(ctx, t);
  drawSparks(ctx, t);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const [view, shake] = [viewAt(t), shakeAt(t)];
  inWorld(ctx, view, shake, () => drawScene(ctx, cast.scene));
  drawSpeedLines(ctx, t);
  inWorld(ctx, view, shake, () => drawActors(ctx, cast, t));
  drawRulerLabel(ctx, t, view);
  drawPops(ctx, t);
  for (const c of CAPTIONS) drawCaption(ctx, c, captionAlpha(c, t));
}

export function createGulpArmadillo(ctx: CanvasRenderingContext2D): Short {
  const cast: Cast = { scene: paintScene(), boa: bakeBoa(), tail: bakeTail(), armadillo: bakeArmadillo() };
  return withCredit({ loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpArmadilloAudio }, ctx, PAPER_ON_DARK, CREDIT);
}
