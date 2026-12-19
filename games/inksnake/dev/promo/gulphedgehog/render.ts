import { INK } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { bakeSprite, boilAt, drawSprite, type Sprite } from '../sprites';
import { renderGulpHedgehogAudio } from './audio';
import { BALL_ART } from './ballArt';
import { drawSavanna, paintSavanna, type Savanna } from './ground';
import { bakeHog, drawHog, type HogCast } from './hog';
import { bakePython, drawJawsOver, drawPythonBody, drawPythonHead, drawPythonShadow, type PythonCast, pythonShape } from './python';
import {
  alarmAt, BALL_REST, headD, HEAD0, LANDS, ballLocal, CONTACT_AT, flightAt, HEAVES, hogAt, HOG_SCALE, LOOP_S, nextHogAt, PY_SCALE, ROLL_AT, ROLL_S, SPIT_AT, spinAt,
  squeezeAt, shake, UNROLL_AT, wrap, camX, CAM_ANCHOR_Y, CAM_Y, ZOOM, type Flight,
} from './story';
import { CAPTIONS, captionAlpha, CREDIT_TEXT, type Caption } from './words';
import { drawTextLine } from '../captions';

/** Draws the rock python and hedgehog short (story.ts has the beats). */

interface Cast {
  readonly ground: Savanna;
  readonly python: PythonCast;
  readonly hog: HogCast;
  readonly ball: Sprite;
}

const LEADING = 1.0;

/** One caption in the handwriting face (captions.ts), its lines centred, tilted if it says so. */
function drawCaption(ctx: CanvasRenderingContext2D, c: Caption, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(VIDEO.width / 2, 0);
  ctx.rotate(c.tilt);
  c.lines.forEach((line, i) => drawTextLine(ctx, line, 0, c.y + i * c.size * LEADING, c.size, 700, alpha, c.ink));
  ctx.restore();
}

/** Dusk: the ground cooled towards mauve at the top, warm over the middle, the edges deepened. */
function drawDusk(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, '#9c86a8');
  g.addColorStop(0.45, '#e8b894');
  g.addColorStop(1, '#c09484');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  const v = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  v.addColorStop(0, 'rgba(30,18,40,0)');
  v.addColorStop(0.6, 'rgba(30,18,40,0.28)');
  v.addColorStop(1, 'rgba(24,12,34,0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** A cartoon dust puff: a ring of lumps, cream with an ink line, swelling and fading. */
function drawPuff(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, since: number, life: number): void {
  if (since < 0 || since > life) return;
  const u = since / life;
  const r = size * (0.45 + 0.75 * (1 - (1 - u) ** 2));
  ctx.save();
  ctx.globalAlpha = 1 - u * u;
  const lumps = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, r: r * 0.46 };
  });
  const all = [...lumps, { x, y, r: r * 0.8 }];
  // The ink outline first, a little bigger, so only the puff's outer edge shows it.
  for (const [colour, grow] of [[INK, 4], ['#fbf1d8', 0]] as const) {
    ctx.fillStyle = colour;
    for (const c of all) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r + grow, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Comic impact lines round a point. */
function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, since: number): void {
  if (since < 0 || since > 0.4) return;
  const u = since / 0.4;
  ctx.save();
  ctx.globalAlpha = 1 - u;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const [r0, r1] = [size * (0.7 + 0.5 * u), size * (1.05 + 0.7 * u)];
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAlarm(ctx: CanvasRenderingContext2D, t: number): void {
  const a = alarmAt(t);
  if (a <= 0) return;
  ctx.save();
  ctx.translate(BALL_REST.x + 30, 600);
  ctx.rotate(0.12);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 260, 700, 1, { fill: '#e0412e', halo: '#fffaf0' });
  ctx.restore();
}

const wedge = (ctx: CanvasRenderingContext2D): void => {
  // Behind the skull's point the head hides the ball: it shows ahead of the snout and round it.
  const tip = 17 * PY_SCALE;
  ctx.beginPath();
  ctx.moveTo(tip, 0);
  ctx.lineTo(tip - 300, 300);
  ctx.lineTo(1400, 300);
  ctx.lineTo(1400, -300);
  ctx.lineTo(tip - 300, -300);
  ctx.closePath();
  ctx.clip();
};

/** The ball in the python's mouth, in the head's own frame, half hidden by the skull. */
function drawBallInMouth(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const s = pythonShape(t);
  const sq = squeezeAt(t);
  ctx.save();
  ctx.translate(s.head.x, s.head.y);
  ctx.rotate(s.angle);
  wedge(ctx);
  const jitter = 3 * Math.sin(t * 60) * (t > 5.85 && t < SPIT_AT ? 1 : 0);
  const local = t < CONTACT_AT ? (BALL_REST.x - HEAD0.x - headD(t)) / PY_SCALE : ballLocal(t);
  ctx.translate(local * PY_SCALE, jitter);
  ctx.scale(1 + 0.05 * sq, 1 - 0.2 * sq);
  drawSprite(ctx, cast.ball, boil, { x: 0, y: 0, scale: HOG_SCALE, rotation: -s.angle + 0.15 * shake(t) });
  ctx.restore();
}

function drawFlight(ctx: CanvasRenderingContext2D, cast: Cast, f: Flight, t: number, boil: number): void {
  const lift = 1 + f.z / 260;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(f.x + 12, f.y + 30, 80 / lift, 64 / lift, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawSprite(ctx, cast.ball, boil, { x: f.x, y: f.y - f.z, scale: HOG_SCALE * lift, rotation: spinAt(t) });
}

/** The camera: a push in on the action, following it a little to the right for the spit. */
function camera(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.translate(VIDEO.width / 2, CAM_ANCHOR_Y);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-camX(t), -CAM_Y);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  ctx.fillStyle = '#c9a56e';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.save();
  camera(ctx, t);
  drawSavanna(ctx, cast.ground);
  ctx.restore();
  drawDusk(ctx);
  ctx.save();
  camera(ctx, t);
  const shape = pythonShape(t);
  drawPythonShadow(ctx, shape);
  const first = hogAt(t);
  const next = nextHogAt(t);
  drawPythonBody(ctx, cast.python, t, boil, shape);
  drawPythonHead(ctx, cast.python, t, boil, shape);
  if (t >= ROLL_AT + ROLL_S && t < SPIT_AT + 0.16) {
    drawBallInMouth(ctx, cast, t, boil);
    drawJawsOver(ctx, cast.python, t, boil, shape);
  }
  const flight = t >= SPIT_AT + 0.16 && t < UNROLL_AT ? flightAt(t) : null;
  if (flight) drawFlight(ctx, cast, flight, t, boil);
  if (first) drawHog(ctx, cast.hog, first, boil);
  if (next) drawHog(ctx, cast.hog, next, boil);
  const mouth = { x: shape.head.x + 32 * PY_SCALE, y: shape.head.y };
  drawPuff(ctx, BALL_REST.x + 70, BALL_REST.y + 60, 45, t - CONTACT_AT, 0.45);
  HEAVES.forEach((h) => drawImpact(ctx, mouth.x + 40, mouth.y, 150, t - h));
  drawPuff(ctx, LANDS[0]!.x - 20, LANDS[0]!.y, 55, t - (SPIT_AT + 0.42), 0.45);
  drawPuff(ctx, LANDS[1]!.x, LANDS[1]!.y, 40, t - (SPIT_AT + 0.66), 0.35);
  drawAlarm(ctx, t);
  ctx.restore();
  for (const c of CAPTIONS) drawCaption(ctx, c, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

export async function createGulpHedgehog(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { ground: paintSavanna(), python: bakePython(), hog: bakeHog(), ball: bakeSprite(BALL_ART, 'ball', 7, 520) };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpHedgehogAudio };
}
