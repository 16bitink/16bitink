import { INK, PAPER, Pen } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { makePaper } from '../backdrop';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { drawExclaim } from '../gape/effects';
import { drawInkCloud } from '../inkcloud/cloud';
import { VIDEO, type Short } from '../short';
import { makeSprite, type Sprite } from '../sprites';
import { makeCanvas } from '../../../src/art/pen';
import { renderOctoDreamAudio } from './audio';
import { drawCat } from './cat';
import { drawHappyCrab } from './crab';
import { drawDen } from './den';
import { drawSleeper, makeOctoLayers } from './octo';
import { drawBrain, drawBubble, drawDreamSwirl, drawFloor, drawHeart, drawMonitor, drawWires } from './props';
import { captionAt, CREDIT, KEY_WORDS, TEXT } from './script';
import { drawCurtains } from './stage';
import {
  AT, CUTS, boilAt, brainAt, bubbleAt, busyAt, catAt, crabAt, curtainAt, inkSince, LOOP_S, moodFlash, octoAt, panelAt, sceneAt, sharkAt, shockAt, skinAt, washAt, washOf, wrap,
} from './story';

/** Draws "Watch this octopus… while it SLEEPS" (story.ts has the choreography). */

const GOLD = '#f6c453';
const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };
const KEY: TextInk = { fill: GOLD, halo: '#05091a' };
const CAPTION_MAX_W = 980;

const SHARK_RES = 5;

type Ctx = CanvasRenderingContext2D;

/** The spoken phrase, every word at full strength from the moment it appears; key words in gold. */
const ramp01 = (t: number, a: number, b: number): number => Math.min(1, Math.max(0, (t - a) / (b - a)));

function drawCaption(ctx: Ctx, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  const words = now.line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  const left = VIDEO.width / 2 - (total * k) / 2;
  const centres = natural.map((_, i) => left + (natural.slice(0, i).reduce((s, w) => s + w + space, 0) + natural[i]! / 2) * k);
  words.forEach((w, i) => drawTextLine(ctx, w, centres[i]!, TEXT.caption.y, size * k, 700, 1, KEY_WORDS.has(w) ? KEY : PAPER_ON_INK));
}

function drawCredit(ctx: Ctx, t: number): void {
  const alpha = creditAt(t, LOOP_S);
  if (alpha > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, alpha, PAPER_ON_DARK);
}

function drawWash(ctx: Ctx, paper: HTMLCanvasElement, id: ReturnType<typeof washAt>): void {
  const w = washOf(id);
  ctx.drawImage(paper, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, w.top);
  g.addColorStop(1, w.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** Floating "z"s above a sleeper, rising and fading; whole cycles a loop. */
function drawZs(ctx: Ctx, x: number, y: number, t: number, size: number, ink: TextInk): void {
  for (let i = 0; i < 3; i++) {
    const p = (((t * 0.55 + i / 3) % 1) + 1) % 1;
    const a = Math.sin(Math.PI * p);
    drawTextLine(ctx, i === 1 ? 'Z' : 'z', x + 60 * i + 22 * Math.sin(p * 6 + i), y - 190 * p, size * (0.7 + 0.5 * p), 700, a * 0.9, ink);
  }
}

function drawSweat(ctx: Ctx, x: number, y: number, k: number, t: number, boil: number): void {
  if (k <= 0.01) return;
  const pen = new Pen(ctx, 1900 + (boil % BOIL_FRAMES) * 977, 0.8);
  for (let i = 0; i < 5; i++) {
    const fall = (((t * 1.6 + i * 0.37) % 1) + 1) % 1;
    const dx = (i - 2) * 120;
    const dy = -60 + 160 * fall;
    const drop = [{ x: x + dx, y: y + dy - 30 }, { x: x + dx + 16, y: y + dy + 6 }, { x: x + dx, y: y + dy + 20 }, { x: x + dx - 16, y: y + dy + 6 }];
    ctx.save();
    ctx.globalAlpha = k * (1 - fall);
    pen.fill(drop, '#bfe6f5', 1);
    pen.closed(drop, 3, INK);
    ctx.restore();
  }
}

function createShort(ctx: Ctx): Short {
  const paper = makePaper();
  const layers = makeOctoLayers();
  const shark: Sprite = makeSprite('shark', SHARK_RES, 'light');
  const inkLayer = document.createElement('canvas');
  inkLayer.width = VIDEO.width;
  inkLayer.height = VIDEO.height;
  const inkCtx = inkLayer.getContext('2d')!;

  const sleeper = (t: number, boil: number): void => drawSleeper(ctx, layers, octoAt(t), skinAt(t), t, boil);

  const drawDenShot = (t: number, boil: number): void => {
    const wash = washAt(t);
    drawWash(ctx, paper, wash);
    drawDen(ctx, boil, wash === 'dark' || wash === 'stage' ? 0.55 : 1);
    sleeper(t, boil);
    const gasp = t >= AT.its1 && t < AT.color ? Math.min(1, (t - AT.its1) / 0.12) : 0;
    if (gasp > 0) {
      const wob = Math.sin(t * 30) * 0.06;
      drawExclaim(ctx, 170, 640, 230 * gasp, -0.3 + wob);
      drawExclaim(ctx, 910, 600, 260 * gasp, 0.3 - wob);
      drawExclaim(ctx, 540, 380, 200 * gasp, wob);
    }
  };

  const drawBrainShot = (t: number, boil: number): void => {
    drawWash(ctx, paper, 'lab');
    const b = brainAt(t);
    drawMonitor(ctx, panelAt(t), busyAt(t), t, boil);
    sleeper(t, boil);
    drawWires(ctx, [{ x: 480, y: 860 }, { x: 610, y: 850 }], [{ x: 170, y: 520 }, { x: 910, y: 520 }], ramp01(t, CUTS.brain + 0.3, CUTS.brain + 0.9), boil);
    if (b.pop > 0.01) drawBrain(ctx, 540, 650, 200 * b.pop, b.glow, boil, t);
  };

  const drawDreamShot = (t: number, boil: number): void => {
    const nightmare = t >= AT.not;
    drawWash(ctx, paper, washAt(t));
    drawZs(ctx, 330, 1040, t, 110, PAPER_ON_INK);
    sleeper(t, boil);
    const grow = bubbleAt(t);
    drawBubble(ctx, 500, 500, 430, 215, grow, { x: 470, y: 900 }, boil, nightmare ? '#9a82c4' : '#dcd0f5');
    if (grow > 0.6) {
      ctx.save();
      ctx.beginPath();
      const rx = 430 * grow * 0.93;
      const ry = 215 * grow * 0.9;
      ctx.ellipse(500, 500, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      const c = crabAt(t);
      drawDreamSwirl(ctx, 500, 500, t, grow * (1 - Math.min(1, c.show * 1.6)), boil);
      if (c.show > 0.01 && c.out < 1) {
        const k = 1.0 * (0.5 + 0.5 * c.show);
        ctx.save();
        ctx.translate(500 - 520 * c.out * 1.4, 540 - 60 * c.bounce * (1 - c.out));
        ctx.rotate(0.12 * Math.sin(t * 7) + c.out * -0.8);
        drawHappyCrab(ctx, 0, 0, k, 0.5 + 0.5 * Math.sin(t * 9), boil);
        ctx.restore();
      }
      if (c.show > 0.6 && c.out < 0.2) {
        ([[240, 480, 0], [740, 500, 0.4], [600, 430, 0.8]] as const).forEach(([hx, hy, ph]) => {
          const p = (((t * 0.9 + ph) % 1) + 1) % 1;
          drawHeart(ctx, hx + 20 * Math.sin(p * 5), hy - 140 * p, 52, Math.sin(Math.PI * p) * c.show, boil);
        });
      }
      const s = sharkAt(t);
      if (s.come > 0.01) {
        const k = 740 / shark.bodyPx;
        const x = 500 + 900 * (1 - s.come) ** 2;
        ctx.save();
        ctx.translate(x - 30 * s.snap, 510);
        ctx.scale(-k, k);
        ctx.rotate(-0.05 * s.snap);
        ctx.drawImage(shark.frames[boil % BOIL_FRAMES]!, -shark.frames[0]!.width / 2, -shark.frames[0]!.height / 2);
        ctx.restore();
      }
      ctx.restore();
    }
    const shock = shockAt(t);
    if (shock > 0.01) {
      drawExclaim(ctx, 480, 980, 220 * shock, -0.25);
      drawExclaim(ctx, 960, 940, 240 * shock, 0.25);
      drawSweat(ctx, 700, 960, shock, t, boil);
    }
    const since = inkSince(t);
    if (since >= 0) drawInkCloud(ctx, inkCtx, 700, 1060, 1.1, since, boil % BOIL_FRAMES);
  };

  const drawCatShot = (t: number, boil: number): void => {
    drawWash(ctx, paper, 'room');
    drawFloor(ctx, 1010, boil);
    const m = catAt(t);
    drawCat(ctx, 545, 800, 1.2, m, boil);
    drawZs(ctx, 250, 470, t, 130, { fill: PAPER, halo: '#7a3a1c' });
  };

  const drawStageShot = (t: number, boil: number): void => {
    drawWash(ctx, paper, 'den');
    drawDen(ctx, boil, 1);
    sleeper(t, boil);
    drawCurtains(ctx, curtainAt(t), boil);
  };

  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scene = sceneAt(t);
    if (scene === 'den') drawDenShot(t, boil);
    else if (scene === 'brain') drawBrainShot(t, boil);
    else if (scene === 'dream') drawDreamShot(t, boil);
    else if (scene === 'cat') drawCatShot(t, boil);
    else drawStageShot(t, boil);
    const flash = moodFlash(t);
    if (flash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${flash})`;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    }
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderOctoDreamAudio };
}

export async function createOctoDream(ctx: CanvasRenderingContext2D): Promise<Short> {
  return createShort(ctx);
}
