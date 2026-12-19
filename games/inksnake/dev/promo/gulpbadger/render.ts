import { drawTextLine } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpBadgerAudio } from './audio';
import { type BadgerCast, bakeBadger, drawBadger } from './badger';
import { drawVeld, paintVeld, type Veld } from './ground';
import { bakePython, drawPythonBody, drawPythonHead, drawPythonShadow, lipPoint, type PythonCast, pythonAt } from './python';
import { badgerAt, BD_K, LANE_Y, LOOP_S, RUMP_A, wrap } from './story';
import { cameraAt, CAM_Y, toScreen, ZOOM } from './camera';
import { CAPTIONS, captionAlpha, CREDIT_TEXT, puzzleAt, sandAt, shakeAt } from './words';

/** Draws the python and honey badger short (story.ts has the beats). */

interface Cast {
  readonly veld: Veld;
  readonly python: PythonCast;
  readonly badger: BadgerCast;
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  for (const c of CAPTIONS) {
    const a = captionAlpha(c, t);
    c.lines.forEach((line, i) => drawTextLine(ctx, line, VIDEO.width / 2, c.y + i * c.size * 1.1, c.size, 700, a));
  }
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

function drawSand(ctx: CanvasRenderingContext2D, t: number, rumpX: number, y: number): void {
  ctx.save();
  for (const g of sandAt(t, rumpX, y)) {
    ctx.globalAlpha = g.alpha;
    ctx.fillStyle = '#e8b98a';
    ctx.strokeStyle = '#7a4a2c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, tt: number): void {
  const t = wrap(tt);
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const python = pythonAt(t);
  const badger = badgerAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.save();
  ctx.translate(VIDEO.width / 2, CAM_Y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-cameraAt(t), -LANE_Y);
  drawVeld(ctx, cast.veld);
  // The badger first: the python's body and head lie over whatever of it is inside.
  drawPythonShadow(ctx, python);
  drawBadger(ctx, cast.badger, badger, boil);
  drawPythonBody(ctx, cast.python, python, boil);
  drawPythonHead(ctx, cast.python, python, boil, t);
  drawSand(ctx, t, badger.x + Math.cos(badger.rot) * RUMP_A * BD_K, badger.y);
  ctx.restore();
  const pz = puzzleAt(t);
  if (pz) {
    const lip = lipPoint(python);
    const at = toScreen(lip.x, lip.y, t);
    drawTextLine(ctx, '?', at.x - 70, at.y - 170 - 50 * pz.rise, 190 * pz.size, 700, pz.alpha);
  }
  ctx.restore();
  drawWords(ctx, t);
}

export async function createGulpBadger(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { veld: paintVeld(), python: bakePython(), badger: bakeBadger() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, seconds), audio: renderGulpBadgerAudio };
}
