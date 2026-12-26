import { RED } from '../../../src/art/palette';
import { CAPTION_FONT, drawTextLine } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpPeacockAudio } from './audio';
import { bakeBird, type BirdCast, birdOut, drawBird, drawLegs, trainRoot } from './birdDraw';
import { drawDown } from './down';
import { bakePython, type PythonCast } from './pythonArt';
import { clipMeal, drawMouth, drawPython, drawPythonShadow } from './pythonDraw';
import { rigAt } from './rig';
import { drawScene, paintScene, type Scene } from './scene';
import { fanOpen, FEET_Y, LOOP_S, rimAt, shakeAt, viewAt, wrap } from './story';
import { bakeTrain, drawSouvenir, drawTrain, souvenirOut, type TrainCast } from './train';
import { type Caption, captionAlpha, CAPTIONS, popAt, SHOUTS } from './words';

/** Draws the python and peacock short (story.ts has the beats). */
interface Cast {
  readonly scene: Scene;
  readonly python: PythonCast;
  readonly bird: BirdCast;
  readonly train: TrainCast;
}
const ANCHOR = { x: 540, y: 800 } as const;
const CAPTION_WIDTH = 940;

function drawCaption(ctx: CanvasRenderingContext2D, c: Caption, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.font = `700 ${c.size}px ${CAPTION_FONT}`;
  const widest = Math.max(...c.lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  const size = c.size * Math.min(1, CAPTION_WIDTH / widest);
  c.lines.forEach((line, i) => drawTextLine(ctx, line, VIDEO.width / 2, c.y + i * size * 0.96, size, 700, alpha));
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  for (const c of CAPTIONS) drawCaption(ctx, c, captionAlpha(c, t));
  for (const s of SHOUTS) {
    const pop = popAt(s, t);
    if (!pop) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.turn);
    ctx.scale(pop.scale, pop.scale);
    drawTextLine(ctx, s.text, 0, 0, s.size, 700, pop.alpha, { fill: RED, halo: '#fffaf0' });
    ctx.restore();
  }
}

/** The bird's soft shadow, long to the left with the evening sun. */
function drawBirdShadow(ctx: CanvasRenderingContext2D, t: number): void {
  if (!birdOut(t)) return;
  const root = trainRoot(t);
  const spread = Math.max(0.2, 1 - fanOpen(t));
  ctx.save();
  ctx.translate(root.x + 40 - 170 * spread, FEET_Y + 4);
  ctx.scale(300 + 200 * spread, 40);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(50,24,30,0.5)');
  g.addColorStop(0.6, 'rgba(50,24,30,0.28)');
  g.addColorStop(1, 'rgba(50,24,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawWorld(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const rig = rigAt(t);
  drawScene(ctx, cast.scene);
  drawBirdShadow(ctx, t);
  drawPythonShadow(ctx, rig);
  // Until it's swallowed the train stands behind everything; going in, it lies in the mouth.
  const behind = rimAt(t) < 200;
  if (behind) drawTrain(ctx, cast.train, t, trainRoot(t));
  drawMouth(ctx, rig);
  if (birdOut(t)) {
    ctx.save();
    clipMeal(ctx, rig, true);
    drawLegs(ctx, cast.bird, t, boil);
    ctx.restore();
  }
  ctx.save();
  clipMeal(ctx, rig);
  if (souvenirOut(t) && t < 7.45) drawSouvenir(ctx, cast.train, t, rig);
  if (!behind && !(t > 7.6 && t < 12.15)) drawTrain(ctx, cast.train, t, trainRoot(t));
  if (birdOut(t)) drawBird(ctx, cast.bird, t, boil);
  if (souvenirOut(t) && t >= 7.45) drawSouvenir(ctx, cast.train, t, rig);
  ctx.restore();
  drawPython(ctx, cast.python, rig, t, boil);
  drawDown(ctx, t);
}

/** Warm light from the sun, the corners in shade. */
function drawLight(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(560, 800, 480, 540, 900, 1250);
  g.addColorStop(0, 'rgba(60,24,20,0)');
  g.addColorStop(1, 'rgba(60,24,20,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const [view, shake] = [viewAt(t), shakeAt(t)];
  ctx.save();
  ctx.translate(ANCHOR.x + shake.x, ANCHOR.y + shake.y);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-view.x, -view.y);
  drawWorld(ctx, cast, t);
  ctx.restore();
  drawLight(ctx);
  drawWords(ctx, t);
}

export function createGulpPeacock(ctx: CanvasRenderingContext2D): Short {
  const cast: Cast = { scene: paintScene(), python: bakePython(), bird: bakeBird(), train: bakeTrain() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpPeacockAudio };
}
